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
import { PERMISSION_CATALOG } from '../model/access-control.js';

const AssignRoleFormSchema = z.object({
  memberId: z.uuid('Member ID must be a valid UUID.'),
  roleId: z.uuid('Role ID must be a valid UUID.'),
});

const RolePermissionsFormSchema = z.object({
  roleId: z.uuid('Role ID must be a valid UUID.'),
  permissionKeys: z
    .array(z.string())
    .min(1, 'Select at least one permission.'),
});

const SuspendMemberFormSchema = z.object({
  memberId: z.uuid('Member ID must be a valid UUID.'),
});

function formatFieldError(error: unknown): string {
  if (typeof error === 'string') return error;
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }
  return 'Invalid value';
}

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

  const serverError = formatApiError(
    mutation.error,
    'Failed to assign role.',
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
          <div>
            <label htmlFor="assign-role-member-id">Member ID to assign</label>
            <input
              id="assign-role-member-id"
              name="memberId"
              type="text"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors.map(formatFieldError).join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>

      <form.Field name="roleId">
        {(field) => (
          <div>
            <label htmlFor="assign-role-role-id">Role ID to assign</label>
            <input
              id="assign-role-role-id"
              name="roleId"
              type="text"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors.map(formatFieldError).join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>

      {feedback && <p role="status">{feedback}</p>}
      {serverError && <p role="alert">{serverError}</p>}

      <button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? 'Assigning...' : 'Assign role'}
      </button>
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
          <div>
            <label htmlFor="role-permissions-role-id">
              Role ID to configure
            </label>
            <input
              id="role-permissions-role-id"
              name="roleId"
              type="text"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors.map(formatFieldError).join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>

      <form.Field name="permissionKeys">
        {(field) => (
          <fieldset>
            <legend>Permissions</legend>
            {PERMISSION_CATALOG.map((permission) => {
              const checked = field.state.value.includes(permission.key);
              return (
                <div key={permission.key}>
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
                    <code>{permission.key}</code> — {permission.description}
                  </label>
                </div>
              );
            })}
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors.map(formatFieldError).join(', ')}
              </p>
            )}
          </fieldset>
        )}
      </form.Field>

      {feedback && <p role="status">{feedback}</p>}
      {serverError && <p role="alert">{serverError}</p>}

      <button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? 'Updating...' : 'Update role permissions'}
      </button>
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
          <div>
            <label htmlFor="suspend-member-id">Member ID to suspend</label>
            <input
              id="suspend-member-id"
              name="memberId"
              type="text"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors.map(formatFieldError).join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>

      {feedback && <p role="status">{feedback}</p>}
      {serverError && <p role="alert">{serverError}</p>}

      <button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? 'Suspending...' : 'Suspend member'}
      </button>
    </form>
  );
}

export function AccessAdministration() {
  const canManageRoles = useHasPermission('roles.manage');
  const canManageMembers = useHasPermission('members.manage');

  return (
    <section>
      <h2>Access administration</h2>
      <p>
        Assign roles, adjust role permissions, and suspend organization
        members. Use the member and role UUIDs from your organization records.
      </p>

      {!canManageRoles && !canManageMembers && (
        <p>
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
        <section>
          <h3>Suspend member</h3>
          <p>
            Suspending a member immediately revokes their active sessions for
            this organization.
          </p>
          <SuspendMemberForm />
        </section>
      )}
    </section>
  );
}
