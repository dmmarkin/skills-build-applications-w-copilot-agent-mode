import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

type InputRecord = Record<string, unknown>;

function isInputRecord(input: unknown): input is InputRecord {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

function badRequest(message: string): never {
  throw Object.assign(new Error(message), { status: 400 });
}

function notFound(message: string): never {
  throw Object.assign(new Error(message), { status: 404 });
}

function requiredText(input: InputRecord, key: string): string {
  const value = input[key];
  if (typeof value !== 'string' || value.trim().length === 0) {
    badRequest(`${key} is required`);
  }
  return value.trim();
}

function objectIdList(value: unknown): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some((id) => typeof id !== 'string' || !mongoose.isObjectIdOrHexString(id))) {
    badRequest('members must be an array of valid user IDs');
  }
  return [...new Set(value)];
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isInputRecord(input)) badRequest('Activity details are required');
  const userId = requiredText(input, 'userId');
  const teamId = requiredText(input, 'teamId');
  const type = requiredText(input, 'type');
  const minutes = input.minutes;
  if (!mongoose.isObjectIdOrHexString(userId) || !mongoose.isObjectIdOrHexString(teamId)) {
    badRequest('userId and teamId must be valid IDs');
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    badRequest('minutes must be at least 1');
  }

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user) notFound('User not found');
  if (!team) notFound('Team not found');

  return Activity.create({
    user: user._id,
    team: team._id,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isInputRecord(input)) badRequest('Team details are required');
  const name = requiredText(input, 'name');
  const mascot = requiredText(input, 'mascot');
  const members = objectIdList(input.members);
  const existingMembers = await User.find({ _id: { $in: members } }).select('_id team').lean();
  if (existingMembers.length !== members.length) notFound('One or more team members were not found');
  const team = await Team.create({ name, mascot, members });
  await Promise.all([
    Team.updateMany(
      { _id: { $ne: team._id }, members: { $in: members } },
      { $pull: { members: { $in: members } } },
    ),
    User.updateMany({ _id: { $in: members } }, { $set: { team: team._id } }),
  ]);
  return team;
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().select('_id name').lean(),
    Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: pointsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

const activityFocus: Record<string, string> = {
  cycle: 'endurance',
  run: 'endurance',
  strength: 'strength',
  walk: 'endurance',
};

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) notFound('User not found');

  const [recentActivity, workouts] = await Promise.all([
    Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean(),
    Workout.find().lean(),
  ]);
  const availableFocuses = new Set(workouts.map((workout) => workout.focus));
  const recentFocus = recentActivity
    ? activityFocus[recentActivity.type] ?? recentActivity.type
    : undefined;
  const focus = availableFocuses.has(user.fitnessGoal)
    ? user.fitnessGoal
    : recentFocus && availableFocuses.has(recentFocus)
      ? recentFocus
      : user.fitnessGoal;
  const reason = recentActivity
    ? `Recommended based on your recent ${recentActivity.type} activity and ${user.fitnessGoal} goal.`
    : `Recommended to support your ${user.fitnessGoal} goal.`;

  return workouts
    .sort((left, right) => Number(right.focus === focus) - Number(left.focus === focus))
    .map((workout) => ({ ...workout, reason }));
}

export { User };
