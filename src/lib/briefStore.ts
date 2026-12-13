// Saved briefs and the daily limit, in the S3 bucket of the Amplify s3 integration (BUCKET_NAME, BUCKET_REGION).
// No bucket configured means no new briefs: the limits cannot be checked, so the page stays closed.
import { S3Client, GetObjectCommand, PutObjectCommand, NoSuchKey } from "@aws-sdk/client-s3";
import { importsLatest } from "./data";

const Bucket = process.env.BUCKET_NAME;
const s3 = Bucket ? new S3Client({ region: process.env.BUCKET_REGION }) : null;
const DAILY_CAP = Number(process.env.BRIEFS_DAILY_CAP || 50);

export const ready = () => s3 != null;

// One brief per district, crop, language and import data month: new data makes a new brief.
const briefKey = (lgd: string, crop: string, lang: string) => `briefs/${importsLatest}/${lgd}-${crop}-${lang}.txt`;

async function read(Key: string) {
  try {
    const r = await s3!.send(new GetObjectCommand({ Bucket, Key }));
    return { body: await r.Body!.transformToString(), etag: r.ETag };
  } catch (e) {
    if (e instanceof NoSuchKey) return null;
    throw e;
  }
}

export async function getBrief(lgd: string, crop: string, lang: string) {
  if (!s3) return null;
  return (await read(briefKey(lgd, crop, lang)))?.body ?? null;
}

export async function saveBrief(lgd: string, crop: string, lang: string, text: string) {
  await s3!.send(new PutObjectCommand({ Bucket, Key: briefKey(lgd, crop, lang), Body: text, ContentType: "text/plain; charset=utf-8" }));
}

// A report of a wrong number, one file each, read by the site owner.
export async function saveReport(lang: string, report: object) {
  const now = new Date().toISOString();
  const Key = `reports/${now.slice(0, 10)}/${now.slice(11, 19).replaceAll(":", "")}-${crypto.randomUUID()}.json`;
  const Body = JSON.stringify({ time: now, lang, ...report }, null, 2);
  await s3!.send(new PutObjectCommand({ Bucket, Key, Body, ContentType: "application/json" }));
}

// Takes one slot from today's limit (UTC day). Conditional writes keep two requests from taking the same slot.
// kind "" is the brief limit; "reports-" is a separate counter for reports.
export async function takeSlot(kind = "", cap = DAILY_CAP): Promise<boolean> {
  const Key = `limits/${kind}${new Date().toISOString().slice(0, 10)}.json`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const cur = await read(Key);
    const used = cur ? JSON.parse(cur.body).used : 0;
    if (used >= cap) return false;
    try {
      await s3!.send(new PutObjectCommand({
        Bucket, Key, Body: JSON.stringify({ used: used + 1 }), ContentType: "application/json",
        ...(cur ? { IfMatch: cur.etag } : { IfNoneMatch: "*" }),
      }));
      return true;
    } catch (e: any) {
      const status = e?.$metadata?.httpStatusCode;
      if (status !== 412 && status !== 409) throw e;   // someone else wrote first: read again
    }
  }
  return false;
}
