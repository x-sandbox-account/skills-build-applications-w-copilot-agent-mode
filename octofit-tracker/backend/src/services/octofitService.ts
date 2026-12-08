import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function badRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function notFound(message: string) {
  return Object.assign(new Error(message), { status: 404 });
}

function recordInput(input: unknown): Record<string, unknown> {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw badRequest('Request body must be an object');
  }
  return input as Record<string, unknown>;
}

function requiredText(value: unknown, field: string) {
  if (typeof value !== 'string' || !value.trim()) {
    throw badRequest(`${field} is required`);
  }
  return value.trim();
}

function objectId(value: unknown, field: string) {
  if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value)) {
    throw badRequest(`${field} must be a valid ID`);
  }
  return value;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  const body = recordInput(input);
  const userId = objectId(body.userId, 'userId');
  const teamId = objectId(body.teamId, 'teamId');
  const type = requiredText(body.type, 'type');
  if (typeof body.minutes !== 'number' || !Number.isFinite(body.minutes) || body.minutes <= 0) {
    throw badRequest('minutes must be a positive number');
  }

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user) throw notFound('User not found');
  if (!team) throw notFound('Team not found');
  if (!user.team || user.team.toString() !== team._id.toString()) {
    throw badRequest('User does not belong to team');
  }

  return Activity.create({
    user: user._id,
    team: team._id,
    type,
    minutes: body.minutes,
    points: body.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  const body = recordInput(input);
  const name = requiredText(body.name, 'name');
  const mascot = requiredText(body.mascot, 'mascot');
  const memberIds = body.members === undefined
    ? []
    : Array.isArray(body.members)
      ? [...new Set(body.members.map((member) => objectId(member, 'members')))]
      : (() => { throw badRequest('members must be an array of user IDs'); })();

  const users = await User.find({ _id: { $in: memberIds } }).select('_id').lean();
  if (users.length !== memberIds.length) throw notFound('One or more team members were not found');

  const team = await Team.create({ name, mascot, members: users.map((user) => user._id) });
  await Promise.all([
    Team.updateMany(
      { _id: { $ne: team._id }, members: { $in: users.map((user) => user._id) } },
      { $pull: { members: { $in: users.map((user) => user._id) } } },
    ),
    User.updateMany({ _id: { $in: users.map((user) => user._id) } }, { $set: { team: team._id } }),
  ]);
  return team;
}

export async function getLeaderboard() {
  const [teams, pointTotals] = await Promise.all([
    Team.find().select('name').lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const totalsByTeam = new Map(pointTotals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  return teams
    .map((team) => ({ teamName: team.name, totalPoints: totalsByTeam.get(team._id.toString()) ?? 0 }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw notFound('User not found');

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const activityFocus: Record<string, string> = {
    run: 'endurance',
    cycle: 'endurance',
    walk: 'endurance',
    strength: 'strength',
  };
  const focus = recentActivity
    ? activityFocus[recentActivity.type.toLowerCase()] ?? user.fitnessGoal
    : user.fitnessGoal;
  const workouts = await Workout.find().lean();
  const reason = recentActivity
    ? `Based on your recent ${recentActivity.type} activity`
    : `Matches your ${focus} fitness goal`;

  return workouts
    .filter((workout) => workout.focus.toLowerCase() === focus.toLowerCase())
    .map((workout) => ({ ...workout, reason }));
}

export { User };
