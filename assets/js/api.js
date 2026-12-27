/* ============================================================
   معمل — the one seam between the UI and the data.
   Every function is one POST to /api/<name>. The server side of
   each name is in server/api.mjs, where the Odoo model it will
   become is written above the handler.
   ============================================================ */
import { store } from "./store.js";

export const API_BASE = "/api/";

async function call(name, params = {}) {
  const res = await fetch(API_BASE + name, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-mamal-role": store.get().role || "client" },
    body: JSON.stringify(params || {}),
    credentials: "same-origin"
  });
  let data = {};
  try { data = await res.json(); } catch {}
  if (!res.ok) {
    const err = new Error(data.error || "request-failed");
    err.code = data.error || "request-failed";
    throw err;
  }
  return data.result;
}

/* session */
export const me = () => call("me");
export const signIn = (payload) => call("signIn", payload);
export const signUp = (payload) => call("signUp", payload);
export const signOut = () => call("signOut");

/* catalogue */
export const listTests = () => call("listTests");
export const listLabs = () => call("listLabs");

/* client */
export const clientDashboard = () => call("clientDashboard");
export const createRequest = (payload) => call("createRequest", payload);
export const listMyRequests = () => call("listMyRequests");
export const getRequest = (id) => call("getRequest", { id });
export const acceptBid = (bidId) => call("acceptBid", { bidId });
export const listJobs = () => call("listJobs");
export const getJob = (id) => call("getJob", { id });
export const approveMilestone = (milestoneId) => call("approveMilestone", { milestoneId });
export const releaseMilestone = (milestoneId) => call("releaseMilestone", { milestoneId });
export const requestRevision = (milestoneId, note) => call("requestRevision", { milestoneId, note });
export const approveHours = (ids) => call("approveHours", { ids });
export const disputeHours = (id, note) => call("disputeHours", { id, note });
export const logTime = (payload) => call("logTime", payload);
export const listInvoices = () => call("listInvoices");
export const getInvoice = (id) => call("getInvoice", { id });
export const payInvoice = (id) => call("payInvoice", { id });
export const listReports = () => call("listReports");
export const getReport = (id) => call("getReport", { id });

/* lab */
export const labDashboard = () => call("labDashboard");
export const listOpenRequests = () => call("listOpenRequests");
export const listMyBids = () => call("listMyBids");
export const placeBid = (payload) => call("placeBid", payload);
export const submitReport = (payload) => call("submitReport", payload);
export const getEarnings = () => call("getEarnings");

/* support */
export const listTickets = () => call("listTickets");
export const getTicket = (id) => call("getTicket", { id });
export const createTicket = (payload) => call("createTicket", payload);
export const replyTicket = (id, body) => call("replyTicket", { id, body });
export const closeTicket = (id) => call("closeTicket", { id });

/* profile */
export const getProfile = () => call("getProfile");
export const saveProfile = (payload) => call("saveProfile", payload);

/* admin */
export const adminOverview = () => call("adminOverview");
export const adminUsers = () => call("adminUsers");
export const adminRequests = () => call("adminRequests");
export const adminTickets = () => call("adminTickets");
export const adminSettings = () => call("adminSettings");
export const adminSetUserStatus = (id, status) => call("adminSetUserStatus", { id, status });
export const adminReassignJob = (jobId, labId) => call("adminReassignJob", { jobId, labId });
export const adminCloseTicket = (id) => call("adminCloseTicket", { id });
export const adminSaveSettings = (payload) => call("adminSaveSettings", payload);
