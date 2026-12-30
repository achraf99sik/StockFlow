import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { z } from 'zod';
import {
  useAssignRoleMutation,
  useHasPermission,
  useSetRolePermissionsMutation,
  useSuspendMemberMutation,
} from '@auth/index.js';
import { formatApiError } from '@shared/api/errors.js';
import { Button } from '@shared/ui/Button.js';
import { FieldError, TextField } from '@shared/ui/FormFields.js';
import { PERMISSION_CATALOG } from '../model/access-control.js';

const AssignRoleFormSchema = z.object({
  memberId: z.uuid('Member ID must be a valid UUID.'),
  roleId: z.uuid('Role ID must be a valid UUID.'),
});

const RolePermissionsFormSchema = z.object({
  roleId: z.uuid('Role ID must be a valid UUID.'),
  permissionKeys: z.array(z.string()).min(1, 'Select at least one permission.'),
});

const SuspendMemberFormSchema = z.object({
  memberId: z.uuid('Member ID must be a valid UUID.'),
});

function AssignRoleForm() {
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
            <TextField
              id="assign-role-member-id"
              name="memberId"
              label="Member ID to assign"
              field={field}
            />
          )}
        </form.Field>

        <form.Field name="roleId">
          {(field) => (
            <TextField
              id="assign-role-role-id"
              name="roleId"
              label="Role ID to assign"
              field={field}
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

function RolePermissionsForm() {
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
          <TextField
            id="role-permissions-role-id"
            name="roleId"
            label="Role ID to configure"
            field={field}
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
                    className="rounded-lg border border-slate-200 bg-white p-3"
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

function SuspendMemberForm() {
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
          <TextField
            id="suspend-member-id"
            name="memberId"
            label="Member ID to suspend"
            field={field}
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

  return (
    <section>
      <header className="space-y-1">
        <h2>Access administration</h2>
        <p>
          Assign roles, adjust role permissions, and suspend organization
          members. Use the member and role UUIDs from your organization
          records.
        </p>
      </header>

      {!canManageRoles && !canManageMembers && (
        <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-slate-600">
          Managing roles and members requires roles.manage or members.manage
          permission.
        </p>
      )}

      {canManageRoles && (
        <>
          <section>
            <h3>Assign role to member</h3>
            <AssignRoleForm />
          </section>
          <section>
            <h3>Update role permissions</h3>
            <RolePermissionsForm />
          </section>
        </>
      )}

      {canManageMembers && (
        <section className="border-rose-200 bg-rose-50/60">
          <div className="space-y-1">
            <h3>Suspend member</h3>
            <p>
              Suspending a member immediately revokes their active sessions for
              this organization.
            </p>
          </div>
          <SuspendMemberForm />
        </section>
      )}
    </section>
  );
}
