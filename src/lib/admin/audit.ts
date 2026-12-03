/**
 * Admin audit log (PROJECT_SPEC.md section 11, Stage 9). The table is
 * service-role only, so writes go through the admin client; the actor is always
 * the user the server already authenticated, never a form value.
 */

export type AuditEntry = {
  actor: string;
  action: string;
  entity: string;
  entityId: string | null;
  diff?: Record<string, unknown> | null;
};

/** Never let a logging failure break the admin action itself. */
export async function writeAudit(entry: AuditEntry): Promise<void> {
  try {
    const { createSupabaseAdminClient } = await import('@/lib/supabase/admin');
    const admin = createSupabaseAdminClient();
    const { error } = await admin.from('audit_log').insert({
      actor: entry.actor,
      action: entry.action,
      entity: entry.entity,
      entity_id: entry.entityId,
      diff: (entry.diff ?? null) as never,
    });
    if (error) console.error('[audit] write failed', error.message);
  } catch (error) {
    console.error('[audit] skipped', error);
  }
}
