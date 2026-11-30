import { canRespond, canViewPost } from "./privileges";
import { listKey } from "./event";

const {
  setAdd,
  setsRemove,
  deleteAll,
  getSetsMembers,
  isSetMember,
  setsCount,
  sortedSetAdd,
  getSortedSetRevRange,
} = (require.main as NodeJS.Module).require("./src/database");
const { getUsersFields } = (require.main as NodeJS.Module).require("./src/user");

export type Response = "yes" | "maybe" | "no";
const values: Response[] = ["yes", "maybe", "no"];

export type ResponsesCount = {
  [R in Response]: number;
};

// Log of response changes per event, newest last (score = timestamp). Each member is
// a JSON string; the timestamp inside keeps members unique.
const historyKey = (pid: number) => `${listKey}:pid:${pid}:responses:history`;
const HISTORY_LIMIT = 500;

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
  if (!uid || !(await canRespond(pid, uid))) {
    throw Error("[[error:no-privileges]]");
  }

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
    await sortedSetAdd(historyKey(pid), timestamp, JSON.stringify(entry));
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

export type ResponseCollection = {
  [R in Response]: User[];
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

  const [yes, maybe, no] = await Promise.all(
    responseUids.map((uids) => getUsersFields(uids, userFields))
  );

  return {
    yes,
    maybe,
    no,
  };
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
  if (!(await canViewPost(pid, uid))) {
    throw Error("[[error:no-privileges]]");
  }

  const raw: string[] = await getSortedSetRevRange(
    historyKey(pid),
    0,
    HISTORY_LIMIT - 1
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
