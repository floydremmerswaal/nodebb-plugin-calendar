import { canRespond, canViewPost } from "./privileges";
import { listKey, eventExists } from "./event";

const {
  setAdd,
  setsRemove,
  deleteAll,
  getSetsMembers,
  isSetMember,
  setsCount,
  sortedSetAdd,
  sortedSetCard,
  sortedSetRemove,
  getSortedSetRevRange,
} = (require.main as NodeJS.Module).require("./src/database");
const { getUsersFields } = (require.main as NodeJS.Module).require("./src/user");

export type Response = "yes" | "maybe" | "no";
const values: Response[] = ["yes", "maybe", "no"];

export type ResponsesCount = {
  [R in Response]: number;
};

// Log of response changes per event (and per occurrence of a repeating event),
// score = timestamp. Each member is a JSON string; the timestamp inside keeps members
// unique. Only the newest HISTORY_KEEP entries are kept.
const historyKey = (pid: number, day?: string) =>
  day
    ? `${listKey}:pid:${pid}:responses:day:${day}:history`
    : `${listKey}:pid:${pid}:responses:history`;
const HISTORY_KEEP = 500;

const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
const checkDay = (day?: string) => {
  if (day && !dayPattern.test(day)) {
    throw Error("[[error:invalid-data]]");
  }
};

// Serialise submissions per user and event, so "previous" in the history is read
// after the previous submission has been written (double clicks).
const pending = new Map<string, Promise<unknown>>();
const serialised = <T>(key: string, task: () => Promise<T>): Promise<T> => {
  const run = (pending.get(key) || Promise.resolve())
    .catch(() => undefined)
    .then(task);
  pending.set(key, run);
  const cleanup = () => {
    if (pending.get(key) === run) {
      pending.delete(key);
    }
  };
  run.then(cleanup, cleanup);
  return run;
};

const trimHistory = async (key: string) => {
  if ((await sortedSetCard(key)) > HISTORY_KEEP) {
    const old: string[] = await getSortedSetRevRange(key, HISTORY_KEEP, -1);
    if (old.length) {
      await sortedSetRemove(key, old);
    }
  }
};

export interface ResponseHistoryEntry {
  uid: number;
  from: Response | null; // null = first response
  to: Response;
  day: string | null; // occurrence of a repeating event, null otherwise
  timestamp: number;
}

const responseKeys = (pid: number, day?: string) =>
  values.map((val) =>
    day
      ? `${listKey}:pid:${pid}:responses:day:${day}:${val}`
      : `${listKey}:pid:${pid}:responses:${val}`
  );

// Current response without privilege checks (internal use).
const currentResponse = async (
  pid: number,
  uid: number,
  day?: string
): Promise<Response | null> => {
  const arr = await Promise.all(
    responseKeys(pid, day).map((key) => isSetMember(key, uid))
  );
  const index = arr.findIndex((val) => !!val);
  return index === -1 ? null : values[index];
};

const submitResponse = async ({
  pid,
  uid,
  value,
  day,
}: {
  pid: number;
  uid: number;
  value: Response;
  day?: string;
}): Promise<void> => {
  if (!values.includes(value)) {
    throw Error("[[error:invalid-data]]");
  }
  checkDay(day);
  if (!uid || !(await canRespond(pid, uid))) {
    throw Error("[[error:no-privileges]]");
  }
  if (!(await eventExists(pid))) {
    throw Error("[[error:invalid-data]]");
  }

  await serialised(`${pid}:${uid}`, () => storeResponse({ pid, uid, value, day }));
};

const storeResponse = async ({
  pid,
  uid,
  value,
  day,
}: {
  pid: number;
  uid: number;
  value: Response;
  day?: string;
}): Promise<void> => {
  const previous = await currentResponse(pid, uid, day);

  let toAddKey;
  let toRemoveKeys;
  if (day) {
    toAddKey = `${listKey}:pid:${pid}:responses:day:${day}:${value}`;
    toRemoveKeys = values
      .filter((val) => val !== value)
      .map((val) => `${listKey}:pid:${pid}:responses:day:${day}:${val}`);
  } else {
    toAddKey = `${listKey}:pid:${pid}:responses:${value}`;
    toRemoveKeys = values
      .filter((val) => val !== value)
      .map((val) => `${listKey}:pid:${pid}:responses:${val}`);
  }

  await Promise.all([
    setsRemove(toRemoveKeys, uid),
    setAdd(toAddKey, uid),
    setAdd(`${listKey}:pid:${pid}:responses:lists`, toAddKey),
  ]);

  if (previous !== value) {
    const timestamp = Date.now();
    const entry: ResponseHistoryEntry = {
      uid,
      from: previous,
      to: value,
      day: day || null,
      timestamp,
    };
    const key = historyKey(pid, day);
    await Promise.all([
      sortedSetAdd(key, timestamp, JSON.stringify(entry)),
      // listed so removeAll() deletes per-day history keys too
      day ? setAdd(`${listKey}:pid:${pid}:responses:lists`, key) : null,
    ]);
    await trimHistory(key);
  }
};

const removeAll = async (pid: number): Promise<void> => {
  const lists = await getSetsMembers(`${listKey}:pid:${pid}:responses:lists`);
  const old = values.map((val) => `${listKey}:pid:${pid}:responses:${val}`);
  await deleteAll([
    `${listKey}:pid:${pid}:responses:lists`,
    historyKey(pid),
    ...lists,
    ...old,
  ]);
};

interface User {
  uid: number;
  userslug: string;
  picture: string;
  username: string;
  displayname: string;
  "icon:bgColor": string;
  "icon:text": string;
}

// respondedAt: when the user changed to this response (from the response history);
// null for responses given before history was recorded.
export type RespondedUser = User & { respondedAt: number | null };

export type ResponseCollection = {
  [R in Response]: RespondedUser[];
};

// uid -> timestamp of that user's latest change, if it was to `value`
const respondedAtMap = async (
  pid: number,
  day?: string
): Promise<Map<string, { to: Response; timestamp: number }>> => {
  const raw: string[] = await getSortedSetRevRange(historyKey(pid, day), 0, -1);
  const latest = new Map<string, { to: Response; timestamp: number }>();
  raw.forEach((member) => {
    try {
      const entry = JSON.parse(member) as ResponseHistoryEntry;
      const key = String(entry.uid);
      if (!latest.has(key)) {
        latest.set(key, { to: entry.to, timestamp: entry.timestamp });
      }
    } catch (e) {
      // ignore malformed entries
    }
  });
  return latest;
};

const getAll = async (
  {
    pid,
    uid = 0,
    selection = values,
    day,
  }: { pid: number; uid?: number; selection?: Response[]; day?: string } = {
    pid: 0,
  }
): Promise<ResponseCollection> => {
  checkDay(day);
  if (!(await canViewPost(pid, uid))) {
    throw Error("[[error:no-privileges]]");
  }

  let keys;
  if (day) {
    keys = selection.map(
      (val) => `${listKey}:pid:${pid}:responses:day:${day}:${val}`
    );
  } else {
    keys = selection.map((val) => `${listKey}:pid:${pid}:responses:${val}`);
  }

  const responseUids: string[] = await getSetsMembers(keys);
  const userFields = [
    "uid",
    "userslug",
    "picture",
    "username",
    "displayname", // v4 buildAvatar uses it for the title
    "icon:bgColor",
    "icon:text",
  ];

  const [users, latest] = await Promise.all([
    Promise.all(
      responseUids.map((uids) => getUsersFields(uids, userFields) as Promise<User[]>)
    ),
    respondedAtMap(pid, day),
  ]);
  const withTime = (list: User[] = [], value: Response): RespondedUser[] =>
    list.map((user) => {
      const change = latest.get(String(user.uid));
      return {
        ...user,
        respondedAt: change && change.to === value ? change.timestamp : null,
      };
    });

  const collection = {} as ResponseCollection;
  selection.forEach((value, i) => {
    collection[value] = withTime(users[i], value);
  });
  return collection;
};

export interface ResponseHistoryItem extends ResponseHistoryEntry {
  user: User;
}

// Newest first. For repeating events pass `day` to get that occurrence only.
const getHistory = async ({
  pid,
  uid = 0,
  day,
}: {
  pid: number;
  uid?: number;
  day?: string;
}): Promise<ResponseHistoryItem[]> => {
  checkDay(day);
  if (!(await canViewPost(pid, uid))) {
    throw Error("[[error:no-privileges]]");
  }

  const raw: string[] = await getSortedSetRevRange(
    historyKey(pid, day),
    0,
    HISTORY_KEEP - 1
  );
  const entries = raw
    .map((member) => {
      try {
        return JSON.parse(member) as ResponseHistoryEntry;
      } catch (e) {
        return null;
      }
    })
    .filter(
      (e): e is ResponseHistoryEntry =>
        !!e && values.includes(e.to) && (e.day || null) === (day || null)
    );

  const users: User[] = await getUsersFields(
    entries.map((e) => e.uid),
    [
      "uid",
      "userslug",
      "picture",
      "username",
      "displayname",
      "icon:bgColor",
      "icon:text",
    ]
  );

  return entries.map((entry, i) => ({ ...entry, user: users[i] }));
};

const getUserResponse = async ({
  pid,
  uid,
  day,
}: {
  pid: number;
  uid: number;
  day?: string;
}): Promise<Response> => {
  if (!uid || !(await canRespond(pid, uid))) {
    throw Error("[[error:no-privileges]]");
  }

  let keys;
  if (day) {
    keys = values.map(
      (val) => `${listKey}:pid:${pid}:responses:day:${day}:${val}`
    );
  } else {
    keys = values.map((val) => `${listKey}:pid:${pid}:responses:${val}`);
  }

  const arr = await Promise.all(keys.map((key) => isSetMember(key, uid)));
  return values[arr.findIndex((val) => !!val)];
};

async function getResponsesCount(pidOrArray: number): Promise<ResponsesCount>;
async function getResponsesCount(
  pidOrArray: number[]
): Promise<ResponsesCount[]>;
async function getResponsesCount(
  pidOrArray: number | number[]
): Promise<ResponsesCount[] | ResponsesCount> {
  // iterate over response values and post IDs to create the database keys
  const pids = Array.isArray(pidOrArray) ? pidOrArray : [pidOrArray];
  const keys = pids.flatMap((pid) =>
    values.map((val) => `${listKey}:pid:${pid}:responses:${val}`)
  );

  const counts = await setsCount(keys);
  const responsesCount = pids.map((pid, index) => ({
    yes: counts[index * 3 + 0],
    maybe: counts[index * 3 + 1],
    no: counts[index * 3 + 2],
  }));

  if (Array.isArray(pidOrArray)) {
    return responsesCount;
  }

  return responsesCount[0];
}

export {
  getHistory,
  submitResponse,
  removeAll,
  getAll,
  getUserResponse,
  getResponsesCount,
};
