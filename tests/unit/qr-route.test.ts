import {afterEach, expect, it, vi} from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/share/route";
import { GET } from "@/app/api/share/[id]/route";

const mocks = vi.hoisted(() => ({
  schedule:vi.fn(), insertShareRecord:vi.fn(), uploadShareObject:vi.fn(),
  downloadShareObject:vi.fn(), getShareRecord:vi.fn(),
}));
vi.mock("@/lib/db", () => ({isSupabaseConfigured:()=>true}));
vi.mock("@/lib/share-store", () => mocks);
vi.mock("@opennextjs/cloudflare", () => ({
  getCloudflareContext:()=>({env:{ QR_EXPIRY:{
    idFromName:(id:string)=>id, get:()=>({schedule:mocks.schedule}),
  }}}),
}));

function request() {
  const body = new FormData();
  body.append("file",new Blob(["fixture"],{type:"image/png"}),"test.png");
  return new NextRequest("https://example.org/api/share",{method:"POST",body});
}
afterEach(()=>{vi.useRealTimers();vi.clearAllMocks();});

it("reserves deletion before uploading and closes access at exactly five minutes",async()=>{
  vi.useFakeTimers({toFake:["Date"]});
  const start = Date.now();
  const result = await POST(request());
  expect(result.status).toBe(201);
  const record = mocks.schedule.mock.calls[0][0];
  expect(Date.parse(record.expires_at)).toBe(start+300000);
  expect(mocks.insertShareRecord).toHaveBeenCalledBefore(mocks.schedule);
  expect(mocks.schedule).toHaveBeenCalledBefore(mocks.uploadShareObject);
  mocks.getShareRecord.mockResolvedValue(record);
  mocks.downloadShareObject.mockResolvedValue(Buffer.from("fixture"));
  const ctx = {params:Promise.resolve({id:record.id})};
  vi.setSystemTime(start+299999);
  expect((await GET(request(),ctx)).status).toBe(200);
  vi.setSystemTime(start+300000);
  expect((await GET(request(),ctx)).status).toBe(410);
  expect(mocks.downloadShareObject).toHaveBeenCalledTimes(1);
});
it("does not upload when alarm registration fails",async()=>{
  mocks.schedule.mockRejectedValueOnce(new Error("unavailable"));
  expect((await POST(request())).status).toBe(500);
  expect(mocks.uploadShareObject).not.toHaveBeenCalled();
});
