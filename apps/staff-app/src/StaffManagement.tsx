import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { supabase } from "./lib/supabase";
import { useToast } from "./design-system/toast";
import { color, font, radius } from "./design-system/tokens";

type EmployeeRole = "Manager" | "Staff";

type Employee = {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: EmployeeRole;
  is_active: boolean;
  must_change_password: boolean;
  created_at?: string;
};

type EmployeeDraft = {
  full_name: string;
  email: string;
  phone: string;
  role: EmployeeRole;
  temporaryPassword: string;
};

const emptyDraft: EmployeeDraft = {
  full_name: "",
  email: "",
  phone: "",
  role: "Staff",
  temporaryPassword: "",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  border: `1px solid ${color.gfa100}`,
  borderRadius: radius.control,
  padding: "10px 12px",
  fontFamily: font.sans,
  fontSize: 13,
  color: color.ink,
  outlineColor: color.gfa500,
  background: color.white,
};

const buttonStyle: React.CSSProperties = {
  border: "none",
  borderRadius: radius.control,
  padding: "10px 15px",
  fontFamily: font.sans,
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer",
};

function statusStyle(active: boolean): React.CSSProperties {
  return {
    display: "inline-block",
    padding: "5px 9px",
    borderRadius: radius.pill,
    background: active ? color.statusGreenBg : color.statusRedBg,
    color: active ? color.statusGreen : color.statusRed,
    fontSize: 11,
    fontWeight: 700,
  };
}

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString();
}

export default function StaffManagement() {
  const toast = useToast();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingId, setChangingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [draft, setDraft] = useState<EmployeeDraft>(emptyDraft);

  const loadEmployees = useCallback(async (showMessage = false) => {
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-manage-staff",
        { body: { action: "list" } },
      );

      if (error) {
        throw new Error(error.message || "Could not contact the staff management service.");
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      if (!Array.isArray(data?.employees)) {
        throw new Error("The server returned an invalid employee list.");
      }

      setEmployees(data.employees as Employee[]);
      if (showMessage) toast("Employee list refreshed.");
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : "Employee accounts could not be loaded.";
      toast(message, "red");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadEmployees();
  }, [loadEmployees]);

  const filteredEmployees = useMemo(() => {
    const term = search.trim().toLowerCase();

    return employees.filter((employee) => {
      const matchesSearch =
        !term ||
        employee.full_name?.toLowerCase().includes(term) ||
        employee.email?.toLowerCase().includes(term) ||
        employee.phone?.toLowerCase().includes(term);

      const matchesRole =
        roleFilter === "All" || employee.role === roleFilter;

      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" && employee.is_active) ||
        (statusFilter === "Inactive" && !employee.is_active);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [employees, search, roleFilter, statusFilter]);

  const activeCount = employees.filter((employee) => employee.is_active).length;
  const inactiveCount = employees.length - activeCount;
  const managerCount = employees.filter(
    (employee) => employee.role === "Manager",
  ).length;

  function openCreate() {
    setEditing(null);
    setDraft(emptyDraft);
    setShowForm(true);
  }

  function openEdit(employee: Employee) {
    setEditing(employee);
    setDraft({
      full_name: employee.full_name || "",
      email: employee.email || "",
      phone: employee.phone || "",
      role: employee.role,
      temporaryPassword: "",
    });
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;
    setShowForm(false);
    setEditing(null);
    setDraft(emptyDraft);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const fullName = draft.full_name.trim();
    const phone = draft.phone.trim();

    if (!fullName) {
      toast("Enter the employee's full name.", "amber");
      return;
    }

    if (!editing && !draft.email.trim()) {
      toast("Enter the employee's email address.", "amber");
      return;
    }

    if (!editing && draft.temporaryPassword.length < 12) {
      toast("The temporary password must contain at least 12 characters.", "amber");
      return;
    }

    setSaving(true);

    try {
      const body = editing
        ? {
            action: "update",
            userId: editing.id,
            full_name: fullName,
            phone,
            role: draft.role,
          }
        : {
            action: "create",
            full_name: fullName,
            email: draft.email.trim().toLowerCase(),
            phone,
            role: draft.role,
            temporaryPassword: draft.temporaryPassword,
          };

      const { data, error } = await supabase.functions.invoke(
        "admin-manage-staff",
        { body },
      );

      if (error) {
        throw new Error(error.message || "The employee request failed.");
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      if (!data?.success && !data?.employee) {
        throw new Error("The server did not confirm the employee change.");
      }

      toast(editing ? "Employee details updated." : "Employee account created.");
      setShowForm(false);
      setEditing(null);
      setDraft(emptyDraft);
      await loadEmployees();
    } catch (error) {
      toast(
        error instanceof Error ? error.message : "The employee could not be saved.",
        "red",
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(employee: Employee) {
    const nextStatus = !employee.is_active;
    const actionText = nextStatus ? "activate" : "deactivate";

    if (!window.confirm(
      `Are you sure you want to ${actionText} ${employee.full_name}'s account?`,
    )) {
      return;
    }

    setChangingId(employee.id);

    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-manage-staff",
        {
          body: {
            action: "set_active",
            userId: employee.id,
            is_active: nextStatus,
          },
        },
      );

      if (error) {
        throw new Error(error.message || `Could not ${actionText} the account.`);
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      if (data?.success !== true) {
        throw new Error("The server did not confirm the account status change.");
      }

      toast(
        nextStatus
          ? "Employee account activated."
          : "Employee account deactivated.",
      );

      await loadEmployees();
    } catch (error) {
      toast(
        error instanceof Error ? error.message : "Account status could not be changed.",
        "red",
      );
    } finally {
      setChangingId(null);
    }
  }

  return (
    <div style={{
      padding: "24px 28px 40px",
      maxWidth: 1250,
      margin: "0 auto",
      fontFamily: font.sans,
      color: color.ink,
    }}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: 16,
        flexWrap: "wrap",
        marginBottom: 22,
      }}>
        <div>
          <div style={{
            fontFamily: font.serif,
            fontSize: 25,
            fontWeight: 700,
            color: color.gfa800,
          }}>
            Staff Management
          </div>
          <p style={{
            fontSize: 12,
            color: color.gfa300,
            margin: "6px 0 0",
            lineHeight: 1.6,
          }}>
            Manage employee accounts, roles, and account access for GFH Corp.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          style={{
            ...buttonStyle,
            background: color.gfa800,
            color: color.white,
          }}
        >
          + Add Employee
        </button>
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
        gap: 12,
        marginBottom: 20,
      }}>
        {[
          { label: "Total employees", value: employees.length },
          { label: "Active accounts", value: activeCount },
          { label: "Inactive accounts", value: inactiveCount },
          { label: "Managers", value: managerCount },
        ].map((item) => (
          <div key={item.label} style={{
            background: color.white,
            border: `1px solid ${color.gfa100}`,
            borderRadius: radius.card,
            padding: "17px 18px",
          }}>
            <div style={{ fontSize: 11, color: color.gfa300, marginBottom: 7 }}>
              {item.label}
            </div>
            <div style={{
              fontSize: 25,
              fontWeight: 700,
              color: color.gfa800,
            }}>
              {item.value}
            </div>
          </div>
        ))}
      </div>

      <section style={{
        background: color.white,
        border: `1px solid ${color.gfa100}`,
        borderRadius: radius.card,
        padding: 20,
      }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 17,
        }}>
          <div>
            <div style={{
              fontSize: 15,
              fontWeight: 700,
              color: color.gfa800,
            }}>
              Employee accounts
            </div>
            <div style={{ fontSize: 11, color: color.gfa300, marginTop: 4 }}>
              Only Manager and Staff accounts are listed here.
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadEmployees(true)}
            disabled={loading}
            style={{
              ...buttonStyle,
              background: color.gfa50,
              color: color.gfa800,
              opacity: loading ? 0.6 : 1,
            }}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "minmax(180px, 2fr) repeat(2, minmax(120px, 1fr))",
          gap: 10,
          marginBottom: 16,
        }}>
          <input
            aria-label="Search employees"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email, or phone..."
            style={inputStyle}
          />

          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            style={inputStyle}
          >
            <option value="All">All roles</option>
            <option value="Manager">Manager</option>
            <option value="Staff">Staff</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            style={inputStyle}
          >
            <option value="All">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {loading ? (
          <div style={{ padding: 35, textAlign: "center", color: color.gfa300, fontSize: 13 }}>
            Loading employee accounts...
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div style={{
            padding: 35,
            textAlign: "center",
            color: color.gfa300,
            fontSize: 13,
          }}>
            {employees.length === 0
              ? "No Manager or Staff accounts were found."
              : "No employees match your search or filters."}
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: 760,
              textAlign: "left",
            }}>
              <thead>
                <tr style={{
                  background: color.gfa50,
                  color: color.gfa800,
                  fontSize: 11,
                }}>
                  {["Employee", "Role", "Status", "First login", "Created", "Actions"].map((heading) => (
                    <th key={heading} style={{
                      padding: "12px 10px",
                      fontWeight: 700,
                      borderBottom: `1px solid ${color.gfa100}`,
                    }}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((employee) => (
                  <tr key={employee.id}>
                    <td style={{
                      padding: "13px 10px",
                      borderBottom: `1px solid ${color.gfa50}`,
                    }}>
                      <div style={{ fontSize: 12, fontWeight: 700 }}>
                        {employee.full_name || "Unnamed employee"}
                      </div>
                      <div style={{ fontSize: 11, color: color.gfa300, marginTop: 4 }}>
                        {employee.email}
                      </div>
                      {employee.phone && (
                        <div style={{ fontSize: 11, color: color.gfa300, marginTop: 3 }}>
                          {employee.phone}
                        </div>
                      )}
                    </td>
                    <td style={{
                      padding: "13px 10px",
                      borderBottom: `1px solid ${color.gfa50}`,
                      fontSize: 12,
                    }}>
                      {employee.role}
                    </td>
                    <td style={{
                      padding: "13px 10px",
                      borderBottom: `1px solid ${color.gfa50}`,
                    }}>
                      <span style={statusStyle(employee.is_active)}>
                        {employee.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td style={{
                      padding: "13px 10px",
                      borderBottom: `1px solid ${color.gfa50}`,
                      fontSize: 11,
                    }}>
                      {employee.must_change_password ? (
                        <span style={{ color: color.statusAmber, fontWeight: 600 }}>
                          Required
                        </span>
                      ) : (
                        <span style={{ color: color.statusGreen }}>
                          Completed
                        </span>
                      )}
                    </td>
                    <td style={{
                      padding: "13px 10px",
                      borderBottom: `1px solid ${color.gfa50}`,
                      fontSize: 11,
                      whiteSpace: "nowrap",
                    }}>
                      {formatDate(employee.created_at)}
                    </td>
                    <td style={{
                      padding: "13px 10px",
                      borderBottom: `1px solid ${color.gfa50}`,
                    }}>
                      <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          onClick={() => openEdit(employee)}
                          style={{
                            ...buttonStyle,
                            padding: "7px 10px",
                            background: color.gfa50,
                            color: color.gfa800,
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={changingId === employee.id}
                          onClick={() => void toggleActive(employee)}
                          style={{
                            ...buttonStyle,
                            padding: "7px 10px",
                            background: employee.is_active
                              ? color.statusRedBg
                              : color.statusGreenBg,
                            color: employee.is_active
                              ? color.statusRed
                              : color.statusGreen,
                            opacity: changingId === employee.id ? 0.6 : 1,
                          }}
                        >
                          {changingId === employee.id
                            ? "Saving..."
                            : employee.is_active
                              ? "Deactivate"
                              : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div style={{
          fontSize: 11,
          color: color.gfa300,
          marginTop: 13,
        }}>
          Showing {filteredEmployees.length} of {employees.length} employee accounts.
        </div>
      </section>

      {showForm && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            background: "rgba(10, 30, 55, 0.38)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            overflowY: "auto",
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="employee-form-title"
            style={{
              background: color.white,
              borderRadius: radius.card,
              border: `1px solid ${color.gfa100}`,
              boxShadow: "0 15px 45px rgba(8, 40, 80, 0.2)",
              width: "100%",
              maxWidth: 500,
              padding: 24,
              margin: "auto",
            }}
          >
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 18,
            }}>
              <div id="employee-form-title" style={{
                fontFamily: font.serif,
                fontSize: 21,
                fontWeight: 700,
                color: color.gfa800,
              }}>
                {editing ? "Edit Employee" : "Create Employee Account"}
              </div>
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close form"
                style={{
                  ...buttonStyle,
                  background: color.gfa50,
                  color: color.gfa800,
                  padding: "6px 10px",
                }}
              >
                X
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: "grid", gap: 13 }}>
                <label style={{ fontSize: 12, fontWeight: 600 }}>
                  Full name *
                  <input
                    required
                    maxLength={120}
                    value={draft.full_name}
                    onChange={(event) => setDraft({
                      ...draft,
                      full_name: event.target.value,
                    })}
                    placeholder="Employee full name"
                    style={{ ...inputStyle, marginTop: 6 }}
                  />
                </label>

                <label style={{ fontSize: 12, fontWeight: 600 }}>
                  Email address *
                  <input
                    required
                    type="email"
                    maxLength={254}
                    disabled={!!editing}
                    value={editing ? editing.email : draft.email}
                    onChange={(event) => setDraft({
                      ...draft,
                      email: event.target.value,
                    })}
                    placeholder="employee@example.com"
                    style={{
                      ...inputStyle,
                      marginTop: 6,
                      background: editing ? color.gfa50 : color.white,
                    }}
                  />
                  {editing && (
                    <span style={{
                      display: "block",
                      marginTop: 4,
                      fontSize: 10,
                      color: color.gfa300,
                      fontWeight: 400,
                    }}>
                      Email address cannot be changed here.
                    </span>
                  )}
                </label>

                <label style={{ fontSize: 12, fontWeight: 600 }}>
                  Phone number
                  <input
                    maxLength={40}
                    value={draft.phone}
                    onChange={(event) => setDraft({
                      ...draft,
                      phone: event.target.value,
                    })}
                    placeholder="Phone number (optional)"
                    style={{ ...inputStyle, marginTop: 6 }}
                  />
                </label>

                <label style={{ fontSize: 12, fontWeight: 600 }}>
                  Employee role *
                  <select
                    required
                    value={draft.role}
                    onChange={(event) => setDraft({
                      ...draft,
                      role: event.target.value as EmployeeRole,
                    })}
                    style={{ ...inputStyle, marginTop: 6 }}
                  >
                    <option value="Staff">Staff</option>
                    <option value="Manager">Manager</option>
                  </select>
                </label>

                {!editing && (
                  <label style={{ fontSize: 12, fontWeight: 600 }}>
                    Temporary password *
                    <input
                      required
                      type="password"
                      minLength={12}
                      maxLength={128}
                      autoComplete="new-password"
                      value={draft.temporaryPassword}
                      onChange={(event) => setDraft({
                        ...draft,
                        temporaryPassword: event.target.value,
                      })}
                      placeholder="At least 12 characters"
                      style={{ ...inputStyle, marginTop: 6 }}
                    />
                    <span style={{
                      display: "block",
                      marginTop: 5,
                      fontSize: 10,
                      lineHeight: 1.5,
                      color: color.gfa300,
                      fontWeight: 400,
                    }}>
                      Give this temporary password to the employee securely.
                      They must create a new password at their first sign-in.
                    </span>
                  </label>
                )}
              </div>

              <div style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 9,
                marginTop: 22,
              }}>
                <button
                  type="button"
                  disabled={saving}
                  onClick={closeForm}
                  style={{
                    ...buttonStyle,
                    background: color.gfa50,
                    color: color.gfa800,
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    ...buttonStyle,
                    background: color.gfa800,
                    color: color.white,
                    opacity: saving ? 0.6 : 1,
                  }}
                >
                  {saving
                    ? "Saving..."
                    : editing
                      ? "Save Changes"
                      : "Create Account"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
