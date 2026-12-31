/**
 * Fiche d'un membre du staff et évaluations.
 *
 * Formes reprises de `routes/dashboard/leadership.ts` et `staffEvaluationService.ts`
 * côté bot. Sans ces routes, le repli vide affichait un compte restreint sans date.
 */
import { memberDay } from '../activity';
import { route } from '../backend';
import { DAY, ME, ago, avatarOf, personById } from '../fixtures';
import { DEMO_GUILD_ID } from '../mode';
import { row } from '../model';
import { staffMembers } from './home';

const G = '/api/dashboard/guilds/:guildId';
const PERIOD_DAYS = 30;

const activeStaff = () => staffMembers().filter((s) => s.blacklistEntries.length === 0);

/** Activité cumulée d'une personne sur `days` jours, en partant de `from` jours en arrière. */
function activityOf(userId: string, from: number, days: number) {
  const person = personById(userId);
  const totals = { messages: 0, voiceMinutes: 0 };
  if (!person) return totals;
  for (let day = from; day < from + days; day++) {
    const { messages, voiceMinutes } = memberDay(person, day);
    totals.messages += messages;
    totals.voiceMinutes += voiceMinutes;
  }
  return totals;
}

const score = (value: number, target: number) => Math.min(100, Math.round((value / target) * 100));

function scoresOf(messages: number, voiceMinutes: number, sanctions: number) {
  const activityScore = score(messages, PERIOD_DAYS * 12);
  const presenceScore = score(voiceMinutes, PERIOD_DAYS * 20);
  const moderationScore = score(sanctions, 15);
  return { activityScore, presenceScore, moderationScore, overallScore: Math.round((activityScore + presenceScore + moderationScore) / 3) };
}

/** Les deux dernières périodes de chacun, la plus récente d'abord. */
function evaluations() {
  return [0, 1].flatMap((period) => activeStaff().map((staff) => {
    const of = (p: number) => {
      const activity = activityOf(staff.userId, p * PERIOD_DAYS, PERIOD_DAYS);
      return { ...activity, ...scoresOf(activity.messages, activity.voiceMinutes, staff.stats.sanctionsIssued) };
    };
    const { messages, voiceMinutes, ...scores } = of(period);
    const trendDelta = scores.overallScore - of(period + 1).overallScore;
    return row('StaffEvaluation', {
      id: `eval-${staff.username}-${period}`,
      guildId: DEMO_GUILD_ID,
      staffUserId: staff.userId,
      periodStart: ago((period + 1) * PERIOD_DAYS * DAY),
      periodEnd: ago(period * PERIOD_DAYS * DAY),
      totalMessages: messages,
      totalVoiceMinutes: voiceMinutes,
      sanctionsHandled: staff.stats.sanctionsIssued,
      ...scores,
      trend: trendDelta > 5 ? 'UP' : trendDelta < -5 ? 'DOWN' : 'STABLE',
      trendDelta,
    });
  }));
}

export function registerStaffProfileRoutes(): void {
  route('GET', `${G}/evaluations`, () => {
    const all = evaluations();
    return {
      evaluations: all,
      latestByStaff: all.slice(0, activeStaff().length),
      staffMembers: activeStaff().map(({ userId, displayName }) => ({ userId, displayName })),
      averageScore: Math.round(all.reduce((sum, e) => sum + e.overallScore, 0) / all.length),
    };
  });
  route('POST', `${G}/evaluations/generate`, () => ({ evaluations: evaluations(), count: activeStaff().length }));

  route('GET', '/api/dashboard/users/:userId/profile', ({ params }) => {
    const staff = staffMembers().find((s) => s.userId === params.userId);
    if (!staff) return new Response(JSON.stringify({ error: 'Membre du staff introuvable' }), { status: 404 });
    const person = personById(params.userId);
    const blacklist = staff.blacklistEntries[0] ?? null;
    return {
      staffMember: { ...staff, guildId: DEMO_GUILD_ID },
      publicProfile: {
        userId: staff.userId,
        username: staff.username,
        displayName: staff.displayName,
        avatar: person ? avatarOf(person) : null,
        bio: null,
        isPrivate: false,
        messageCount: staff.stats.totalMessages,
        voiceTimeSeconds: staff.stats.totalVoiceMinutes * 60,
        accountCreatedAt: ago(900 * DAY),
        guildJoinedAt: staff.createdAt,
        lastSeenAt: ago(60),
        roles: [{ name: staff.grade }],
        eventParticipations: [],
      },
      apiKeys: [],
      warnings: staff.warnings.map((w) => ({ ...w, isActive: true, createdAt: ago(10 * DAY) })),
      absences: [],
      testingPeriods: [],
      activities: [],
      notesAbout: [],
      gradeHistory: [],
      stats: { ...staff.stats, activeWarnings: staff.warnings.length },
      isBlacklisted: blacklist !== null,
      blacklistReason: blacklist?.reason ?? null,
      blacklistEndDate: blacklist?.endDate ?? null,
      visibility: { discipline: true, absences: true, tutoring: true, managerNotes: true, apiKeys: staff.userId === ME.id },
    };
  });

  route('GET', `${G}/staff/members/:userId/scorecard`, ({ params }) => {
    const [week, previous] = [0, 7].map((from) => activityOf(params.userId, from, 7));
    const messages = score(week.messages, 84);
    const voice = score(week.voiceMinutes, 140);
    const drop = previous.messages > 0 ? Math.round((1 - week.messages / previous.messages) * 100) : 0;
    return {
      scorecard: {
        burnoutRisk: drop >= 60,
        activityDropPercent: Math.max(0, drop),
        scores: { overall: Math.round((messages + voice + 60 + 70) / 4), messages, voice, moderation: 60, support: 70 },
        messageCount: week.messages,
        previousMessageCount: previous.messages,
        voiceMinutes: week.voiceMinutes,
        previousVoiceMinutes: previous.voiceMinutes,
        sanctionsCount: 3,
        previousSanctionsCount: 2,
        ticketsClosed: 7,
        previousTicketsClosed: 6,
        meetingsAttended: 1,
        previousMeetingsAttended: 1,
      },
    };
  });
  route('GET', `${G}/staff/resignations`, () => ({ resignations: [] }));
}
