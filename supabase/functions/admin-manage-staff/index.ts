import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";


function reply(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

function validEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validEmployeeRole(
  value: unknown,
): value is "Manager" | "Staff" {
  return value === "Manager" || value === "Staff";
}

function validPassword(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= 12 &&
    value.length <= 128
  );
}

async function recordAudit(
  admin: any,
  actorId: string,
  targetId: string,
  action: string,
  beforeData: Record<string, unknown> | null,
  afterData: Record<string, unknown> | null,
) {
  const { error } = await admin
    .from("employee_audit_logs")
    .insert({
      actor_id: actorId,
      target_user_id: targetId,
      action,
      before_data: beforeData,
      after_data: afterData,
    });

  if (error) {
    throw new Error("The employee action could not be recorded in the audit log.");
  }
}

export default {
  fetch: withSupabase(
    {
      auth: "user",
      cors: {
        headers: {
          "Access-Control-Allow-Origin": "https://gfh-admin-dun.vercel.app",
          "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Vary": "Origin",
        },
      },
    },
    async (req, ctx) => {

      if (req.method !== "POST") {
        return reply({ error: "Method not allowed." }, 405);
      }

      const actorId = ctx.userClaims?.id;

      if (!actorId) {
        return reply({ error: "Authentication is required." }, 401);
      }

      const admin = ctx.supabaseAdmin;

      let body: Record<string, unknown>;

      try {
        body = await req.json();
      } catch {
        return reply({ error: "Invalid request body." }, 400);
      }

      const action = cleanText(body.action, 40);

      try {
        // Password changes are restricted to the signed-in employee.
        if (action === "complete_password_change") {
          const newPassword = body.newPassword;

          if (!validPassword(newPassword)) {
            return reply({
              error: "Your new password must contain between 12 and 128 characters.",
            }, 400);
          }

          const { data: profile, error: profileError } = await admin
            .from("profiles")
            .select("id, role, is_active, must_change_password")
            .eq("id", actorId)
            .maybeSingle();

          if (
            profileError ||
            !profile ||
            !profile.is_active ||
            !["Manager", "Staff"].includes(profile.role) ||
            profile.must_change_password !== true
          ) {
            return reply({
              error: "This account is not authorized for this password-change operation.",
            }, 403);
          }

          const { error: passwordError } =
            await admin.auth.admin.updateUserById(actorId, {
              password: newPassword,
            });

          if (passwordError) {
            return reply({
              error: "Supabase could not update your password. Please try again.",
            }, 400);
          }

          const { error: flagError } = await admin
            .from("profiles")
            .update({ must_change_password: false })
            .eq("id", actorId)
            .eq("must_change_password", true);

          if (flagError) {
            return reply({
              error: "Your password was updated, but account setup is not yet complete. Please retry or contact the administrator.",
            }, 500);
          }

          return reply({ success: true });
        }

        // Every employee-management action requires an active Admin.
        const { data: actor, error: actorError } = await admin
          .from("profiles")
          .select("id, role, is_active")
          .eq("id", actorId)
          .maybeSingle();

        if (
          actorError ||
          !actor ||
          actor.role !== "Admin" ||
          actor.is_active !== true
        ) {
          return reply({
            error: "Only an active Admin can manage employee accounts.",
          }, 403);
        }

        if (action === "list") {
          const { data, error } = await admin
            .from("profiles")
            .select(
              "id, email, full_name, phone, role, is_active, must_change_password, created_at",
            )
            .in("role", ["Manager", "Staff"])
            .order("created_at", { ascending: false });

          if (error) {
            return reply({
              error: "Employee accounts could not be loaded.",
            }, 500);
          }

          return reply({ employees: data ?? [] });
        }

        if (action === "create") {
          const fullName = cleanText(body.full_name, 120);
          const email = cleanText(body.email, 254).toLowerCase();
          const phone = cleanText(body.phone, 40);
          const role = body.role;
          const temporaryPassword = body.temporaryPassword;

          if (!fullName || !validEmail(email) || !validEmployeeRole(role)) {
            return reply({
              error: "Enter a valid name, email address, and Manager or Staff role.",
            }, 400);
          }

          if (!validPassword(temporaryPassword)) {
            return reply({
              error: "The temporary password must contain between 12 and 128 characters.",
            }, 400);
          }

          const { data: created, error: createError } =
            await admin.auth.admin.createUser({
              email,
              password: temporaryPassword,
              email_confirm: true,
              user_metadata: {
                full_name: fullName,
                phone,
              },
            });

          if (createError || !created.user) {
            return reply({
              error: createError?.message ?? "The employee account could not be created.",
            }, 400);
          }

          const targetId = created.user.id;

          // The existing Auth trigger creates the profile.
          // The temporary password is never written to the profile or audit log.
          const { data: updatedProfile, error: updateError } = await admin
            .from("profiles")
            .update({
              full_name: fullName,
              phone,
              role,
              is_active: true,
              must_change_password: true,
            })
            .eq("id", targetId)
            .select(
              "id, email, full_name, phone, role, is_active, must_change_password, created_at",
            )
            .single();

          if (updateError || !updatedProfile) {
            await admin.auth.admin.deleteUser(targetId);

            return reply({
              error: "The employee profile could not be prepared. The new Auth account was rolled back.",
            }, 500);
          }

          try {
            await recordAudit(
              admin,
              actorId,
              targetId,
              "created",
              null,
              {
                full_name: fullName,
                email,
                phone,
                role,
                is_active: true,
                must_change_password: true,
              },
            );
          } catch {
            await admin.auth.admin.deleteUser(targetId);

            return reply({
              error: "The audit record could not be saved. The new account was rolled back.",
            }, 500);
          }

          return reply({
            success: true,
            employee: updatedProfile,
          }, 201);
        }

        if (action === "update") {
          const targetId = cleanText(body.userId, 80);

          if (!targetId) {
            return reply({ error: "Employee ID is required." }, 400);
          }

          const { data: before, error: findError } = await admin
            .from("profiles")
            .select("id, email, full_name, phone, role, is_active, must_change_password")
            .eq("id", targetId)
            .maybeSingle();

          if (
            findError ||
            !before ||
            !["Manager", "Staff"].includes(before.role)
          ) {
            return reply({ error: "Employee account not found." }, 404);
          }

          const changes: Record<string, unknown> = {};

          if (body.full_name !== undefined) {
            const value = cleanText(body.full_name, 120);
            if (!value) {
              return reply({ error: "Employee name cannot be empty." }, 400);
            }
            changes.full_name = value;
          }

          if (body.phone !== undefined) {
            changes.phone = cleanText(body.phone, 40);
          }

          if (body.role !== undefined) {
            if (!validEmployeeRole(body.role)) {
              return reply({
                error: "Only Manager and Staff roles can be assigned.",
              }, 400);
            }
            changes.role = body.role;
          }

          if (Object.keys(changes).length === 0) {
            return reply({ error: "No valid employee changes were supplied." }, 400);
          }

          const { data: updated, error: updateError } = await admin
            .from("profiles")
            .update(changes)
            .eq("id", targetId)
            .select(
              "id, email, full_name, phone, role, is_active, must_change_password",
            )
            .single();

          if (updateError || !updated) {
            return reply({
              error: "Employee details could not be updated.",
            }, 400);
          }

          const actionName =
            before.role !== updated.role ? "role_changed" : "updated";

          try {
            await recordAudit(
              admin,
              actorId,
              targetId,
              actionName,
              {
                full_name: before.full_name,
                phone: before.phone,
                role: before.role,
              },
              {
                full_name: updated.full_name,
                phone: updated.phone,
                role: updated.role,
              },
            );
          } catch {
            await admin.from("profiles").update({
              full_name: before.full_name,
              phone: before.phone,
              role: before.role,
            }).eq("id", targetId);

            return reply({
              error: "The audit record could not be saved. The employee changes were rolled back.",
            }, 500);
          }

          return reply({ success: true, employee: updated });
        }

        if (action === "set_active") {
          const targetId = cleanText(body.userId, 80);
          const isActive = body.is_active;

          if (!targetId || typeof isActive !== "boolean") {
            return reply({
              error: "Employee ID and account status are required.",
            }, 400);
          }

          const { data: before, error: findError } = await admin
            .from("profiles")
            .select("id, role, is_active")
            .eq("id", targetId)
            .maybeSingle();

          if (
            findError ||
            !before ||
            !["Manager", "Staff"].includes(before.role)
          ) {
            return reply({ error: "Employee account not found." }, 404);
          }

          if (before.is_active === isActive) {
            return reply({ success: true, message: "Account status is already set." });
          }

          if (!isActive) {
            const { error: profileError } = await admin
              .from("profiles")
              .update({ is_active: false })
              .eq("id", targetId);

            if (profileError) {
              return reply({ error: "The employee account could not be deactivated." }, 500);
            }

            const { error: banError } =
              await admin.auth.admin.updateUserById(targetId, {
                ban_duration: "876000h",
              });

            if (banError) {
              await admin.from("profiles")
                .update({ is_active: true })
                .eq("id", targetId);

              return reply({
                error: "The sign-in restriction could not be applied. Account status was restored.",
              }, 500);
            }
          } else {
            const { error: unbanError } =
              await admin.auth.admin.updateUserById(targetId, {
                ban_duration: "none",
              });

            if (unbanError) {
              return reply({
                error: "The account sign-in restriction could not be removed.",
              }, 500);
            }

            const { error: profileError } = await admin
              .from("profiles")
              .update({ is_active: true })
              .eq("id", targetId);

            if (profileError) {
              await admin.auth.admin.updateUserById(targetId, {
                ban_duration: "876000h",
              });

              return reply({
                error: "The employee profile could not be activated. Sign-in remains restricted.",
              }, 500);
            }
          }

          try {
            await recordAudit(
              admin,
              actorId,
              targetId,
              isActive ? "activated" : "deactivated",
              { is_active: before.is_active },
              { is_active: isActive },
            );
          } catch {
            // Restore the previous account state if auditing fails.
            await admin.from("profiles")
              .update({ is_active: before.is_active })
              .eq("id", targetId);

            await admin.auth.admin.updateUserById(targetId, {
              ban_duration: before.is_active ? "none" : "876000h",
            });

            return reply({
              error: "The audit record could not be saved. The account status was restored.",
            }, 500);
          }

          return reply({
            success: true,
            is_active: isActive,
          });
        }

        return reply({ error: "Unknown employee-management action." }, 400);
      } catch (error) {
        // Never log request bodies, passwords, or authentication secrets.
        console.error(
          "Staff management operation failed:",
          error instanceof Error ? error.message : "Unknown error",
        );

        return reply({
          error: "The requested operation could not be completed.",
        }, 500);
      }
    },
  ),
};

