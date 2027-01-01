import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { z } from 'zod';
import { useAssignRoleMutation, useOrganizationMembersQuery, useOrganizationRolesQuery, useSetRolePermissionsMutation, useSuspendMemberMutation, type OrganizationMemberSummary, type OrganizationRoleSummary } from '@auth/api/auth.queries.js';
import { useHasPermission } from '@auth/model/usePermission.js';
import { formatApiError } from '@shared/api/errors.js';
import { Button } from '@shared/ui/Button.js';
import { FieldError, SelectField } from '@shared/ui/FormFields.js';
import { PERMISSION_CATALOG } from '../model/access-control.js';

const AssignRoleFormSchema = z.object({
  memberId: z.uuid('Select a member.'),
  roleId: z.uuid('Select a role.'),
});

const RolePermissionsFormSchema = z.object({
  roleId: z.uuid('Select a role.'),
  permissionKeys: z.array(z.string()).min(1, 'Select at least one permission.'),
});

const SuspendMemberFormSchema = z.object({
  memberId: z.uuid('Select a member.'),
});

function memberLabel(member: OrganizationMemberSummary): string {
  const name = [member.firstName, member.lastName].filter(Boolean).join(' ');
  return name ? `${name} (${member.email})` : member.email;
}

function roleLabel(role: OrganizationRoleSummary): string {
  return role.key ? `${role.name} (${role.key})` : role.name;
}

interface AssignRoleFormProps {
  members: readonly OrganizationMemberSummary[];
  roles: readonly OrganizationRoleSummary[];
}

function AssignRoleForm({ members, roles }: AssignRoleFormProps) {
  const mutation = useAssignRoleMutation();
  const [feedback, setFeedback] = useState<string | null>(null);

  const form = useForm({
    defaultValues: { memberId: '', roleId: '' },
    validators: { onSubmit: AssignRoleFormSchema },
    onSubmit: ({ value }) => {
      const parsed = AssignRoleFormSchema.parse(value);
      mutation.mutate(parsed, {
        onSuccess: () => setFeedback('Role assigned.'),
      });
    },
  });

  const serverError = formatApiError(mutation.error, 'Failed to assign role.');

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setFeedback(null);
        void form.handleSubmit();
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <form.Field name="memberId">
          {(field) => (
            <SelectField
              id="assign-role-member-id"
              name="memberId"
              label="Member to assign"
              field={field}
              placeholder="Select a member"
              options={members.map((member) => ({
                value: member.id,
                label: memberLabel(member),
              }))}
            />
          )}
        </form.Field>

        <form.Field name="roleId">
          {(field) => (
            <SelectField
              id="assign-role-role-id"
              name="roleId"
              label="Role to assign"
              field={field}
              placeholder="Select a role"
              options={roles.map((role) => ({
                value: role.id,
                label: roleLabel(role),
              }))}
            />
          )}
        </form.Field>
      </div>

      {feedback && <p role="status">{feedback}</p>}
      {serverError && <p role="alert">{serverError}</p>}

      <Button type="submit" variant="primary" disabled={mutation.isPending}>
        {mutation.isPending ? 'Assigning...' : 'Assign role'}
      </Button>
    </form>
  );
}

interface RolePermissionsFormProps {
  roles: readonly OrganizationRoleSummary[];
}

function RolePermissionsForm({ roles }: RolePermissionsFormProps) {
  const mutation = useSetRolePermissionsMutation();
  const [feedback, setFeedback] = useState<string | null>(null);

  const form = useForm({
    defaultValues: { roleId: '', permissionKeys: [] as string[] },
    validators: { onSubmit: RolePermissionsFormSchema },
    onSubmit: ({ value }) => {
      const parsed = RolePermissionsFormSchema.parse(value);
      mutation.mutate(parsed, {
        onSuccess: () => setFeedback('Role permissions updated.'),
      });
    },
  });

  const serverError = formatApiError(
    mutation.error,
    'Failed to update role permissions.',
  );

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setFeedback(null);
        void form.handleSubmit();
      }}
    >
      <form.Field name="roleId">
        {(field) => (
          <SelectField
            id="role-permissions-role-id"
            name="roleId"
            label="Role to configure"
            field={field}
            placeholder="Select a role"
            options={roles.map((role) => ({
              value: role.id,
              label: roleLabel(role),
            }))}
          />
        )}
      </form.Field>

      <form.Field name="permissionKeys">
        {(field) => (
          <fieldset>
            <legend>Permissions</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {PERMISSION_CATALOG.map((permission) => {
                const checked = field.state.value.includes(permission.key);
                return (
                  <div
                    key={permission.key}
                    className="rounded-lg border border-ink-200 bg-white p-3"
                  >
                    <label htmlFor={`role-permission-${permission.key}`}>
                      <input
                        id={`role-permission-${permission.key}`}
                        name="permissionKeys"
                        type="checkbox"
                        value={permission.key}
                        checked={checked}
                        onBlur={field.handleBlur}
                        onChange={() =>
                          field.handleChange(
                            checked
                              ? field.state.value.filter(
                                  (key) => key !== permission.key,
                                )
                              : [...field.state.value, permission.key],
                          )
                        }
                      />
                      <span>
                        <code>{permission.key}</code> —{' '}
                        {permission.description}
                      </span>
                    </label>
                  </div>
                );
              })}
            </div>
            <FieldError errors={field.state.meta.errors} />
          </fieldset>
        )}
      </form.Field>

      {feedback && <p role="status">{feedback}</p>}
      {serverError && <p role="alert">{serverError}</p>}

      <Button type="submit" variant="primary" disabled={mutation.isPending}>
        {mutation.isPending ? 'Updating...' : 'Update role permissions'}
      </Button>
    </form>
  );
}

interface SuspendMemberFormProps {
  members: readonly OrganizationMemberSummary[];
}

function SuspendMemberForm({ members }: SuspendMemberFormProps) {
  const mutation = useSuspendMemberMutation();
  const [feedback, setFeedback] = useState<string | null>(null);

  const form = useForm({
    defaultValues: { memberId: '' },
    validators: { onSubmit: SuspendMemberFormSchema },
    onSubmit: ({ value }) => {
      const parsed = SuspendMemberFormSchema.parse(value);
      mutation.mutate(parsed.memberId, {
        onSuccess: () => setFeedback('Member suspended.'),
      });
    },
  });

  const serverError = formatApiError(
    mutation.error,
    'Failed to suspend member.',
  );

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setFeedback(null);
        void form.handleSubmit();
      }}
    >
      <form.Field name="memberId">
        {(field) => (
          <SelectField
            id="suspend-member-id"
            name="memberId"
            label="Member to suspend"
            field={field}
            placeholder="Select a member"
            options={members.map((member) => ({
              value: member.id,
              label: `${memberLabel(member)} — ${member.status.toLowerCase()}`,
            }))}
          />
        )}
      </form.Field>

      {feedback && <p role="status">{feedback}</p>}
      {serverError && <p role="alert">{serverError}</p>}

      <Button type="submit" variant="danger" disabled={mutation.isPending}>
        {mutation.isPending ? 'Suspending...' : 'Suspend member'}
      </Button>
    </form>
  );
}

export function AccessAdministration() {
  const canManageRoles = useHasPermission('roles.manage');
  const canManageMembers = useHasPermission('members.manage');
  const membersQuery = useOrganizationMembersQuery({
    enabled: canManageRoles || canManageMembers,
  });
  const rolesQuery = useOrganizationRolesQuery({
    enabled: canManageRoles,
  });
  const members = membersQuery.data ?? [];
  const roles = rolesQuery.data ?? [];
  const membersError = formatApiError(
    membersQuery.error,
    'Failed to load organization members.',
  );
  const rolesError = formatApiError(
    rolesQuery.error,
    'Failed to load organization roles.',
  );

  return (
    <section>
      <header className="space-y-1">
        <h2>Access administration</h2>
        <p>
          Assign roles, adjust role permissions, and suspend organization
          members using the lists below.
        </p>
      </header>

      {!canManageRoles && !canManageMembers && (
        <p className="rounded-xl border border-ink-200 bg-ink-50 px-4 py-4 text-ink-600">
          Managing roles and members requires roles.manage or members.manage
          permission.
        </p>
      )}

      {membersError && <p role="alert">{membersError}</p>}
      {canManageRoles && rolesError && <p role="alert">{rolesError}</p>}

      {canManageRoles && (
        <>
          <section>
            <h3>Assign role to member</h3>
            <AssignRoleForm members={members} roles={roles} />
          </section>
          <section>
            <h3>Update role permissions</h3>
            <RolePermissionsForm roles={roles} />
          </section>
        </>
      )}

      {canManageMembers && (
        <section className="border-ink-300 bg-ink-100/60">
          <div className="space-y-1">
            <h3>Suspend member</h3>
            <p>
              Suspending a member immediately revokes their active sessions for
              this organization.
            </p>
          </div>
          <SuspendMemberForm members={members} />
        </section>
      )}
    </section>
  );
}
