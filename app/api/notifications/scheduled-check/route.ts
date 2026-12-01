import { NextRequest, NextResponse } from 'next/server';
import {
  evaluateScheduledAutomations,
  ScheduledEvaluationInput,
} from '@/lib/notification-engine';

/**
 * Scheduled Backend Evaluation Endpoint (/api/notifications/scheduled-check)
 * - Evaluates batch start times + confirmationWindowMinutes (default 10m) against server wall-clock time (Date.now())
 * - Identifies batches with incomplete attendance and generates teacher reminders + "Attendance not marked" student lists
 * - Evaluates confirmed absence notifications + parentReplyTimeoutMinutes (default 30m) against server wall-clock time
 * - Generates parent reply reminders (if configured) and creates staff follow-up tasks when parents have not replied
 * - Does not depend on any browser timer staying active
 */
export async function POST(req: NextRequest) {
  try {
    const configuredCronSecret = process.env.CRON_SECRET?.trim();
    const providedCronHeader = req.headers.get('x-cron-secret')?.trim();

    // If a CRON_SECRET is set and an external scheduler provides a header, verify it
    if (configuredCronSecret && providedCronHeader && providedCronHeader !== configuredCronSecret) {
      return NextResponse.json({ error: 'Unauthorized scheduled check invocation.' }, { status: 401 });
    }

    const body = (await req.json()) as Partial<ScheduledEvaluationInput>;
    if (!body.institute || !body.dateStr) {
      return NextResponse.json(
        { error: 'institute and dateStr are required for scheduled automation evaluation.' },
        { status: 400 }
      );
    }

    const nowEpoch = typeof body.nowEpoch === 'number' ? body.nowEpoch : Date.now();
    const nowTimeLabel =
      body.nowTimeLabel ||
      new Date(nowEpoch).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

    const result = evaluateScheduledAutomations({
      institute: body.institute,
      dateStr: body.dateStr,
      nowEpoch,
      nowTimeLabel,
      batches: Array.isArray(body.batches) ? body.batches : [],
      students: Array.isArray(body.students) ? body.students : [],
      parents: Array.isArray(body.parents) ? body.parents : [],
      attendance: Array.isArray(body.attendance) ? body.attendance : [],
      notifications: Array.isArray(body.notifications) ? body.notifications : [],
      followUps: Array.isArray(body.followUps) ? body.followUps : [],
    });

    return NextResponse.json({
      evaluatedAtEpoch: nowEpoch,
      evaluatedAtLabel: nowTimeLabel,
      ...result,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to run scheduled attendance and parent follow-up check.' },
      { status: 500 }
    );
  }
}
