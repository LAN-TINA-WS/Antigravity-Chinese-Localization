"use strict";
// Copyright Exafunction, Inc.
//
// Payload messages of the `computer` actuator type for the shared
// ActuatorService. Messages only: the envelope (request ids, conversation ids,
// blobs, status, lease notices) is exa.actuator_pb.
//
// Source of truth. The AGY Hub's proto/computer_payload.proto is generated
// from this file by its SDK sync script (copybara:strip lines removed); never
// edit the copy by hand.
//
// R3, R4 and R5 in comments below are, in short: R3 the browser URL policy
// (ComputerUrlPolicy, fail-closed), R4 the app-confinement level the actuator
// enforces (ComputerHello.app_confinement_version), R5 idempotent redispatch
// of a repeated request ID. computeriface's package doc defines them.
Object.defineProperty(exports, "__esModule", { value: true });
exports.ComputerPageVerdictSchema = exports.ComputerPageVerdict = exports.ComputerActionTypeSchema = exports.ComputerActionType = exports.ComputerWindowGeometrySchema = exports.ComputerNamedScreenshotSchema = exports.ComputerCompletedOpSchema = exports.ComputerConfirmationSchema = exports.ComputerAxDiffOp_KindSchema = exports.ComputerAxDiffOp_Kind = exports.ComputerAxDiffOpSchema = exports.ComputerAxDiffSchema = exports.ComputerRunningAppCandidateSchema = exports.ComputerResolvedApp_StatusSchema = exports.ComputerResolvedApp_Status = exports.ComputerResolvedAppSchema = exports.ComputerResultSchema = exports.ComputerUnsupported_FallbackSchema = exports.ComputerUnsupported_Fallback = exports.ComputerUnsupported_ReasonSchema = exports.ComputerUnsupported_Reason = exports.ComputerUnsupportedSchema = exports.ComputerActionResultSchema = exports.ComputerBrowserPageSchema = exports.ComputerUrlPolicySchema = exports.ComputerRectSchema = exports.ComputerApprovalRequestSchema = exports.ComputerParkedOp_DispositionSchema = exports.ComputerParkedOp_Disposition = exports.ComputerParkedOpSchema = exports.ComputerRequestSchema = exports.ComputerVisualHintSchema = exports.ComputerPointSchema = exports.ComputerActionSchema = exports.ComputerAppPolicy_PolicySchema = exports.ComputerAppPolicy_Policy = exports.ComputerAppPolicySchema = exports.ComputerHelloSchema = exports.ComputerGrantsSchema = exports.ComputerGeometrySchema = exports.file_computer_payload = void 0;
const codegenv2_1 = require("@bufbuild/protobuf/codegenv2");
/**
 * Describes the file computer_payload.proto.
 */
exports.file_computer_payload = (0, codegenv2_1.fileDesc)("ChZjb21wdXRlcl9wYXlsb2FkLnByb3RvEhdleGEuY29tcHV0ZXJfcGF5bG9hZF9wYiKWAQoQQ29tcHV0ZXJHZW9tZXRyeRISCgpkaXNwbGF5X2lkGAEgASgNEhQKDHdpZHRoX3BvaW50cxgCIAEoARIVCg1oZWlnaHRfcG9pbnRzGAMgASgBEhQKDHdpZHRoX3BpeGVscxgEIAEoDRIVCg1oZWlnaHRfcGl4ZWxzGAUgASgNEhQKDHNjYWxlX2ZhY3RvchgGIAEoASJBCg5Db21wdXRlckdyYW50cxIVCg1hY2Nlc3NpYmlsaXR5GAEgASgIEhgKEHNjcmVlbl9yZWNvcmRpbmcYAiABKAgi6wUKDUNvbXB1dGVySGVsbG8SPwoMbWFpbl9kaXNwbGF5GAEgASgLMikuZXhhLmNvbXB1dGVyX3BheWxvYWRfcGIuQ29tcHV0ZXJHZW9tZXRyeRI3CgZncmFudHMYAiABKAsyJy5leGEuY29tcHV0ZXJfcGF5bG9hZF9wYi5Db21wdXRlckdyYW50cxISCgpvc192ZXJzaW9uGAMgASgJEhYKDmhlbHBlcl92ZXJzaW9uGAQgASgJEh8KF2FwcF9jb25maW5lbWVudF92ZXJzaW9uGAUgASgNEhkKEWNvbmN1cnJlbnRfYWdlbnRzGAYgASgIEhcKD3N1cHBvcnRzX3NjcmlwdBgHIAEoCBIbChNzcGxpdF9zY3JpcHRfYnVkZ2V0GAggASgIEiUKHXNlbnNpdGl2ZV9hY3Rpb25fY29uZmlybWF0aW9uGAkgASgIEkoKFnBlcnNpc3RlZF9hcHBfcG9saWNpZXMYCiADKAsyKi5leGEuY29tcHV0ZXJfcGF5bG9hZF9wYi5Db21wdXRlckFwcFBvbGljeRIPCgdheF9kaWZmGAsgASgIEhcKD2JhY2tncm91bmRfa2V5cxgMIAEoCBIbChN1bnN1cHBvcnRlZF9yZWFzb25zGA0gASgIEhcKD2ZvcmVncm91bmRfc3RlcBgOIAEoCBIaChJ3aW5kb3dfY29vcmRpbmF0ZXMYDyABKAgSIQoZYmFja2dyb3VuZF93aW5kb3dfcG9pbnRlchgQIAEoCBIWCg5kcmFnX3dheXBvaW50cxgRIAEoCBIXCg9iYWNrZ3JvdW5kX3R5cGUYEiABKAgSGQoRZm9yZWdyb3VuZF9hbHdheXMYEyABKAgSHwoXZXh0ZW5kZWRfd2luZG93X3BvaW50ZXIYFCABKAgSHAoUYmFja2dyb3VuZF9vcGVuX2ZpbGUYFSABKAgSFAoMYXBwX3ByZWNoZWNrGBYgASgIEg8KB2F4X21lbnUYFyABKAgi1AEKEUNvbXB1dGVyQXBwUG9saWN5EhEKCWJ1bmRsZV9pZBgBIAEoCRIPCgd0ZWFtX2lkGAIgASgJEhAKCHBsYXRmb3JtGAMgASgIEkEKBnBvbGljeRgEIAEoDjIxLmV4YS5jb21wdXRlcl9wYXlsb2FkX3BiLkNvbXB1dGVyQXBwUG9saWN5LlBvbGljeRINCgVuYW1lcxgFIAMoCSI3CgZQb2xpY3kSFgoSUE9MSUNZX1VOU1BFQ0lGSUVEEAASCgoGQUxXQVlTEAESCQoFTkVWRVIQAiLrBAoOQ29tcHV0ZXJBY3Rpb24SOQoEdHlwZRgBIAEoDjIrLmV4YS5jb21wdXRlcl9wYXlsb2FkX3BiLkNvbXB1dGVyQWN0aW9uVHlwZRIRCgloYXNfcG9pbnQYAiABKAgSEAoIeF9wb2ludHMYAyABKAESEAoIeV9wb2ludHMYBCABKAESEwoLdG9feF9wb2ludHMYBSABKAESEwoLdG9feV9wb2ludHMYBiABKAESEQoJbW9kaWZpZXJzGAcgAygJEgwKBHRleHQYCCABKAkSDAoEa2V5cxgJIAEoCRIRCglzY3JvbGxfZHgYCiABKAUSEQoJc2Nyb2xsX2R5GAsgASgFEg8KB3dhaXRfbXMYDCABKA0SCwoDYXBwGA0gASgJEgsKA3JlZhgOIAEoCRIPCgdjb25maXJtGA8gASgIEhcKD2luY2x1ZGVfbWVudWJhchgQIAEoCBIRCgl3aW5kb3dfaWQYESABKA0SQAoLdmlzdWFsX2hpbnQYEiABKAsyKy5leGEuY29tcHV0ZXJfcGF5bG9hZF9wYi5Db21wdXRlclZpc3VhbEhpbnQSJAocZXhwZWN0ZWRfd2luZG93X3dpZHRoX3BvaW50cxgTIAEoARIlCh1leHBlY3RlZF93aW5kb3dfaGVpZ2h0X3BvaW50cxgUIAEoARI6Cgp2aWFfcG9pbnRzGBUgAygLMiYuZXhhLmNvbXB1dGVyX3BheWxvYWRfcGIuQ29tcHV0ZXJQb2ludBIPCgdob2xkX21zGBYgASgNEhEKCWZpbGVfcGF0aBgXIAEoCRIRCgltZW51X3BhdGgYGCADKAkiMwoNQ29tcHV0ZXJQb2ludBIQCgh4X3BvaW50cxgBIAEoARIQCgh5X3BvaW50cxgCIAEoASIqChJDb21wdXRlclZpc3VhbEhpbnQSCQoBdRgBIAEoARIJCgF2GAIgASgBIrUGCg9Db21wdXRlclJlcXVlc3QSGAoQbGVhc2VfZ2VuZXJhdGlvbhgBIAEoBBIbChNleHBlY3RlZF9kaXNwbGF5X2lkGAIgASgNEh0KFWV4cGVjdGVkX3dpZHRoX3BvaW50cxgDIAEoARIeChZleHBlY3RlZF9oZWlnaHRfcG9pbnRzGAQgASgBEjgKB2FjdGlvbnMYBSADKAsyJy5leGEuY29tcHV0ZXJfcGF5bG9hZF9wYi5Db21wdXRlckFjdGlvbhIVCg1jYXB0dXJlX2FmdGVyGAYgASgIEhEKCXNldHRsZV9tcxgHIAEoDRIjChttYXhfc2NyZWVuc2hvdF9sb25nX2VkZ2VfcHgYCCABKA0SEQoJcmVhZF9vbmx5GAkgASgIEhoKEmFsbG93ZWRfYnVuZGxlX2lkcxgKIAMoCRI+Cgp1cmxfcG9saWN5GAsgASgLMiouZXhhLmNvbXB1dGVyX3BheWxvYWRfcGIuQ29tcHV0ZXJVcmxQb2xpY3kSEgoKZm9yZWdyb3VuZBgMIAEoCBIZChFheF9zbmFwc2hvdF9hZnRlchgNIAEoCBITCgthY3Rvcl9sYWJlbBgOIAEoCRIZChFsb2NrZWRfYnVuZGxlX2lkcxgPIAMoCRIOCgZzY3JpcHQYECABKAkSPAoJcGFya2VkX29wGBEgASgLMikuZXhhLmNvbXB1dGVyX3BheWxvYWRfcGIuQ29tcHV0ZXJQYXJrZWRPcBJKChByZXF1aXJlX2FwcHJvdmFsGBIgASgLMjAuZXhhLmNvbXB1dGVyX3BheWxvYWRfcGIuQ29tcHV0ZXJBcHByb3ZhbFJlcXVlc3QSHgoWY29uZmlybWF0aW9uX3N1cHBvcnRlZBgTIAEoCBIiChphbHdheXNfYWRtaXR0ZWRfYnVuZGxlX2lkcxgUIAMoCRIbChNheF9iYXNlX3NuYXBzaG90X2lkGBUgASgJEiQKHGZvcmVncm91bmRfYWx3YXlzX2J1bmRsZV9pZHMYFiADKAkSFAoMcmVzb2x2ZV9hcHBzGBcgAygJEh4KFmhhcmRfY29uZmlybWF0aW9uX29ubHkYGCABKAgiwQEKEENvbXB1dGVyUGFya2VkT3ASDQoFbm9uY2UYASABKAwSSgoLZGlzcG9zaXRpb24YAiABKA4yNS5leGEuY29tcHV0ZXJfcGF5bG9hZF9wYi5Db21wdXRlclBhcmtlZE9wLkRpc3Bvc2l0aW9uIlIKC0Rpc3Bvc2l0aW9uEhsKF0RJU1BPU0lUSU9OX1VOU1BFQ0lGSUVEEAASCwoHRVhFQ1VURRABEgsKB0RJU0NBUkQQAhIMCghERUNMSU5FRBADIjwKF0NvbXB1dGVyQXBwcm92YWxSZXF1ZXN0EhAKCGNhdGVnb3J5GAEgASgJEg8KB3N1bW1hcnkYAiABKAkiXwoMQ29tcHV0ZXJSZWN0EhAKCHhfcG9pbnRzGAEgASgBEhAKCHlfcG9pbnRzGAIgASgBEhQKDHdpZHRoX3BvaW50cxgDIAEoARIVCg1oZWlnaHRfcG9pbnRzGAQgASgBIqMBChFDb21wdXRlclVybFBvbGljeRIPCgdlbmZvcmNlGAEgASgIEg0KBWVwb2NoGAYgASgEEh4KFnBvbGljeV9ibG9ja2VkX2RvbWFpbnMYByADKAlKBAgCEAZSD2FsbG93ZWRfZG9tYWluc1IPYmxvY2tlZF9kb21haW5zUhVibG9ja19wcml2YXRlX25ldHdvcmtSD2FsbG93ZWRfc2NoZW1lcyKUAQoTQ29tcHV0ZXJCcm93c2VyUGFnZRIRCglidW5kbGVfaWQYASABKAkSDAoEaG9zdBgCIAEoCRILCgN1cmwYAyABKAkSPQoHdmVyZGljdBgEIAEoDjIsLmV4YS5jb21wdXRlcl9wYXlsb2FkX3BiLkNvbXB1dGVyUGFnZVZlcmRpY3QSEAoIcmVkYWN0ZWQYBSABKAgiuAIKFENvbXB1dGVyQWN0aW9uUmVzdWx0Eg0KBWluZGV4GAEgASgNEgoKAm9rGAIgASgIEhIKCmVycm9yX2NvZGUYAyABKAkSDQoFZXJyb3IYBCABKAkSGgoScmVzb2x2ZWRfYnVuZGxlX2lkGAUgASgJEhQKDGJsb2NrZWRfaG9zdBgGIAEoCRI8Cg10YXJnZXRfYm91bmRzGAcgASgLMiUuZXhhLmNvbXB1dGVyX3BheWxvYWRfcGIuQ29tcHV0ZXJSZWN0EkEKC3Vuc3VwcG9ydGVkGAggASgLMiwuZXhhLmNvbXB1dGVyX3BheWxvYWRfcGIuQ29tcHV0ZXJVbnN1cHBvcnRlZBIUCgxiZ19hbWJpZ3VvdXMYCSABKAgSGQoRcmVwZWF0X3N1cHByZXNzZWQYCiABKAgivgUKE0NvbXB1dGVyVW5zdXBwb3J0ZWQSQwoGcmVhc29uGAEgASgOMjMuZXhhLmNvbXB1dGVyX3BheWxvYWRfcGIuQ29tcHV0ZXJVbnN1cHBvcnRlZC5SZWFzb24SRwoIZmFsbGJhY2sYAiABKA4yNS5leGEuY29tcHV0ZXJfcGF5bG9hZF9wYi5Db21wdXRlclVuc3VwcG9ydGVkLkZhbGxiYWNrEgwKBGNvZGUYAyABKAkSCwoDcmVmGAQgASgJIr8CCgZSZWFzb24SFgoSUkVBU09OX1VOU1BFQ0lGSUVEEAASEAoMTk9fQVhfQUNUSU9OEAESEgoOU0hPV19NRU5VX09OTFkQAhIVChFTRUxFQ1RJT05fSUdOT1JFRBADEhcKE0NPTkZJUk1fVU5TVVBQT1JURUQQBBIWChJCUklER0VfVU5BVkFJTEFCTEUQBRIPCgtPU19VTlRFU1RFRBAGEhMKD0JSSURHRV9ERUdSQURFRBAHEhcKE05PTl9TVEFOREFSRF9XSU5ET1cQCBIXChNXSU5ET1dfVU5JREVOVElGSUVEEAkSEgoOVEFSR0VUX0NPVkVSRUQQChIRCg1BUFBfRlJPTlRNT1NUEAsSDQoJVVNFUl9JRExFEAwSDwoLTk9UX0ZPQ1VTRUQQDRIQCgxTRUNVUkVfRklFTEQQDiK7AQoIRmFsbGJhY2sSGAoURkFMTEJBQ0tfVU5TUEVDSUZJRUQQABIRCg1GQUxMQkFDS19OT05FEAESFwoTRkFMTEJBQ0tfUkVTTkFQU0hPVBACEhgKFEZBTExCQUNLX0FMVEVSTkFUSVZFEAMSHAoYRkFMTEJBQ0tfRk9SRUdST1VORF9TVEVQEAQSFQoRRkFMTEJBQ0tfQVNLX1VTRVIQBRIaChZGQUxMQkFDS19XQUlUX0ZPUl9VU0VSEAYilgkKDkNvbXB1dGVyUmVzdWx0EgoKAm9rGAEgASgIEhIKCmVycm9yX2NvZGUYAiABKAkSDQoFZXJyb3IYAyABKAkSPgoHcmVzdWx0cxgEIAMoCzItLmV4YS5jb21wdXRlcl9wYXlsb2FkX3BiLkNvbXB1dGVyQWN0aW9uUmVzdWx0EhkKEWNvbXBsZXRlZF9hY3Rpb25zGAUgASgNEhsKE3NjcmVlbnNob3Rfd2lkdGhfcHgYBiABKA0SHAoUc2NyZWVuc2hvdF9oZWlnaHRfcHgYByABKA0SOwoIZ2VvbWV0cnkYCCABKAsyKS5leGEuY29tcHV0ZXJfcGF5bG9hZF9wYi5Db21wdXRlckdlb21ldHJ5EhgKEGZvY3VzZWRfYXBwX25hbWUYCSABKAkSGQoRZm9jdXNlZF9idW5kbGVfaWQYCiABKAkSEwoLZm9jdXNlZF9waWQYCyABKAUSHAoUZm9jdXNlZF93aW5kb3dfdGl0bGUYDCABKAkSQwoNYnJvd3Nlcl9wYWdlcxgNIAMoCzIsLmV4YS5jb21wdXRlcl9wYXlsb2FkX3BiLkNvbXB1dGVyQnJvd3NlclBhZ2USGAoQYXhfc25hcHNob3RfdGV4dBgOIAEoCRJICg93aW5kb3dfZ2VvbWV0cnkYDyABKAsyLy5leGEuY29tcHV0ZXJfcGF5bG9hZF9wYi5Db21wdXRlcldpbmRvd0dlb21ldHJ5EkMKDWNvbXBsZXRlZF9vcHMYECADKAsyLC5leGEuY29tcHV0ZXJfcGF5bG9hZF9wYi5Db21wdXRlckNvbXBsZXRlZE9wEhsKE3RvdGFsX2NvbXBsZXRlZF9vcHMYESABKA0SGQoRc2NyaXB0X3ZhbHVlX2pzb24YEiABKAkSSwoRZXh0cmFfc2NyZWVuc2hvdHMYEyADKAsyMC5leGEuY29tcHV0ZXJfcGF5bG9hZF9wYi5Db21wdXRlck5hbWVkU2NyZWVuc2hvdBIaChJtdXRhdGluZ19vcHNfY291bnQYFCABKAUSFgoOcmVhZF9vcHNfY291bnQYFSABKAUSQwoMY29uZmlybWF0aW9uGBYgASgLMi0uZXhhLmNvbXB1dGVyX3BheWxvYWRfcGIuQ29tcHV0ZXJDb25maXJtYXRpb24SFgoOYXhfc25hcHNob3RfaWQYFyABKAkSOAoHYXhfZGlmZhgYIAEoCzInLmV4YS5jb21wdXRlcl9wYXlsb2FkX3BiLkNvbXB1dGVyQXhEaWZmEkEKC3Vuc3VwcG9ydGVkGBkgASgLMiwuZXhhLmNvbXB1dGVyX3BheWxvYWRfcGIuQ29tcHV0ZXJVbnN1cHBvcnRlZBJDCg1yZXNvbHZlZF9hcHBzGBogAygLMiwuZXhhLmNvbXB1dGVyX3BheWxvYWRfcGIuQ29tcHV0ZXJSZXNvbHZlZEFwcBJUChZydW5uaW5nX2FwcF9jYW5kaWRhdGVzGBsgAygLMjQuZXhhLmNvbXB1dGVyX3BheWxvYWRfcGIuQ29tcHV0ZXJSdW5uaW5nQXBwQ2FuZGlkYXRlIoECChNDb21wdXRlclJlc29sdmVkQXBwEg0KBXF1ZXJ5GAEgASgJEkMKBnN0YXR1cxgCIAEoDjIzLmV4YS5jb21wdXRlcl9wYXlsb2FkX3BiLkNvbXB1dGVyUmVzb2x2ZWRBcHAuU3RhdHVzEhEKCWJ1bmRsZV9pZBgDIAEoCRIQCghhcHBfbmFtZRgEIAEoCSJxCgZTdGF0dXMSFgoSU1RBVFVTX1VOU1BFQ0lGSUVEEAASCQoFRk9VTkQQARINCglOT1RfRk9VTkQQAhIKCgZERU5JRUQQAxITCg9CTE9DS0VEX0JZX1VTRVIQBBIUChBIT1NURURfQllfREVOSUVEEAUiQgobQ29tcHV0ZXJSdW5uaW5nQXBwQ2FuZGlkYXRlEhEKCWJ1bmRsZV9pZBgBIAEoCRIQCghhcHBfbmFtZRgCIAEoCSJ1Cg5Db21wdXRlckF4RGlmZhIYChBiYXNlX3NuYXBzaG90X2lkGAEgASgJEjYKA29wcxgCIAMoCzIpLmV4YS5jb21wdXRlcl9wYXlsb2FkX3BiLkNvbXB1dGVyQXhEaWZmT3ASEQoJdHJ1bmNhdGVkGAMgASgIIr4BChBDb21wdXRlckF4RGlmZk9wEjwKBGtpbmQYASABKA4yLi5leGEuY29tcHV0ZXJfcGF5bG9hZF9wYi5Db21wdXRlckF4RGlmZk9wLktpbmQSCwoDcmVmGAIgASgJEgwKBGxpbmUYAyABKAkSEgoKcGFyZW50X3JlZhgEIAEoCSI9CgRLaW5kEhQKEEtJTkRfVU5TUEVDSUZJRUQQABIHCgNBREQQARIKCgZDSEFOR0UQAhIKCgZSRU1PVkUQAyK1AwoUQ29tcHV0ZXJDb25maXJtYXRpb24SDQoFbm9uY2UYASABKAwSDgoGc291cmNlGAIgASgJEg8KB3J1bGVfaWQYAyABKAkSEAoIY2F0ZWdvcnkYBCABKAkSEQoJYnVuZGxlX2lkGAUgASgJEhAKCGFwcF9uYW1lGAYgASgJEhEKCXdpbmRvd19pZBgHIAEoDRIUCgx3aW5kb3dfdGl0bGUYCCABKAkSDAoEcm9sZRgJIAEoCRIPCgdzdWJyb2xlGAogASgJEhIKCmlkZW50aWZpZXIYCyABKAkSDQoFbGFiZWwYDCABKAkSDgoGbWV0aG9kGA0gASgJEhcKD3BheWxvYWRfc3VtbWFyeRgOIAEoCRIZChFyZWNpcGllbnRfc3VtbWFyeRgPIAEoCRIUCgxob3N0X3N1bW1hcnkYECABKAkSFAoMc2VjdXJlX2ZpZWxkGBEgASgIEhMKC2JhdGNoX2NvdW50GBIgASgNEhcKD2V4cGlyZXNfdW5peF9tcxgXIAEoAxISCgpkaXNwbGF5X2lkGBggASgJEhMKC2Nhbl9hcHByb3ZlGBkgASgISgQIExAXIpABChNDb21wdXRlckNvbXBsZXRlZE9wEgsKA3NlcRgBIAEoDRIOCgZtZXRob2QYAiABKAkSCwoDYXBwGAMgASgJEg4KBnRhcmdldBgEIAEoCRIOCgZzdGF0dXMYBSABKAkSFAoMYmdfYW1iaWd1b3VzGAYgASgIEhkKEXJlcGVhdF9zdXBwcmVzc2VkGAcgASgIInAKF0NvbXB1dGVyTmFtZWRTY3JlZW5zaG90EgwKBG5hbWUYASABKAkSEgoKYmxvYl9pbmRleBgCIAEoDRIQCgh3aWR0aF9weBgDIAEoDRIRCgloZWlnaHRfcHgYBCABKA0SDgoGYXBwX2lkGAUgASgJIoEBChZDb21wdXRlcldpbmRvd0dlb21ldHJ5EhEKCXdpbmRvd19pZBgBIAEoDRIRCglidW5kbGVfaWQYAiABKAkSFAoMd2lkdGhfcG9pbnRzGAMgASgBEhUKDWhlaWdodF9wb2ludHMYBCABKAESFAoMc2NhbGVfZmFjdG9yGAUgASgBKqoHChJDb21wdXRlckFjdGlvblR5cGUSJAogQ09NUFVURVJfQUNUSU9OX1RZUEVfVU5TUEVDSUZJRUQQABIjCh9DT01QVVRFUl9BQ1RJT05fVFlQRV9TQ1JFRU5TSE9UEAESHgoaQ09NUFVURVJfQUNUSU9OX1RZUEVfQ0xJQ0sQAhIlCiFDT01QVVRFUl9BQ1RJT05fVFlQRV9ET1VCTEVfQ0xJQ0sQAxIkCiBDT01QVVRFUl9BQ1RJT05fVFlQRV9SSUdIVF9DTElDSxAEEh0KGUNPTVBVVEVSX0FDVElPTl9UWVBFX01PVkUQBRIdChlDT01QVVRFUl9BQ1RJT05fVFlQRV9EUkFHEAYSHQoZQ09NUFVURVJfQUNUSU9OX1RZUEVfVFlQRRAHEhwKGENPTVBVVEVSX0FDVElPTl9UWVBFX0tFWRAIEh8KG0NPTVBVVEVSX0FDVElPTl9UWVBFX1NDUk9MTBAJEh0KGUNPTVBVVEVSX0FDVElPTl9UWVBFX1dBSVQQChIiCh5DT01QVVRFUl9BQ1RJT05fVFlQRV9GT0NVU19BUFAQCxIhCh1DT01QVVRFUl9BQ1RJT05fVFlQRV9CSU5EX0FQUBAMEiQKIENPTVBVVEVSX0FDVElPTl9UWVBFX0FYX1NOQVBTSE9UEA0SIQodQ09NUFVURVJfQUNUSU9OX1RZUEVfQVhfUFJFU1MQDhIlCiFDT01QVVRFUl9BQ1RJT05fVFlQRV9BWF9TRVRfVkFMVUUQDxIiCh5DT01QVVRFUl9BQ1RJT05fVFlQRV9BWF9TRUxFQ1QQEBIiCh5DT01QVVRFUl9BQ1RJT05fVFlQRV9BWF9TQ1JPTEwQERIqCiZDT01QVVRFUl9BQ1RJT05fVFlQRV9XSU5ET1dfU0NSRUVOU0hPVBASEh8KG0NPTVBVVEVSX0FDVElPTl9UWVBFX0FYX0tFWRATEiIKHkNPTVBVVEVSX0FDVElPTl9UWVBFX0NMSUNLX1JFRhAUEiAKHENPTVBVVEVSX0FDVElPTl9UWVBFX0FYX1RZUEUQFRIlCiFDT01QVVRFUl9BQ1RJT05fVFlQRV9UUklQTEVfQ0xJQ0sQFhIlCiFDT01QVVRFUl9BQ1RJT05fVFlQRV9NSURETEVfQ0xJQ0sQFxIiCh5DT01QVVRFUl9BQ1RJT05fVFlQRV9PUEVOX0ZJTEUQGBIdChlDT01QVVRFUl9BQ1RJT05fVFlQRV9NRU5VEBkqowIKE0NvbXB1dGVyUGFnZVZlcmRpY3QSJQohQ09NUFVURVJfUEFHRV9WRVJESUNUX1VOU1BFQ0lGSUVEEAASIQodQ09NUFVURVJfUEFHRV9WRVJESUNUX0FMTE9XRUQQARIhCh1DT01QVVRFUl9QQUdFX1ZFUkRJQ1RfTkVVVFJBTBACEioKJkNPTVBVVEVSX1BBR0VfVkVSRElDVF9ORUVEU19QRVJNSVNTSU9OEAMSJAogQ09NUFVURVJfUEFHRV9WRVJESUNUX1VOUkVBREFCTEUQBRIoCiRDT01QVVRFUl9QQUdFX1ZFUkRJQ1RfUE9MSUNZX0JMT0NLRUQQBiIECAQQBCodQ09NUFVURVJfUEFHRV9WRVJESUNUX0JMT0NLRURiBnByb3RvMw");
/**
 * Describes the message exa.computer_payload_pb.ComputerGeometry.
 * Use `create(ComputerGeometrySchema)` to create a new message.
 */
exports.ComputerGeometrySchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 0);
/**
 * Describes the message exa.computer_payload_pb.ComputerGrants.
 * Use `create(ComputerGrantsSchema)` to create a new message.
 */
exports.ComputerGrantsSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 1);
/**
 * Describes the message exa.computer_payload_pb.ComputerHello.
 * Use `create(ComputerHelloSchema)` to create a new message.
 */
exports.ComputerHelloSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 2);
/**
 * Describes the message exa.computer_payload_pb.ComputerAppPolicy.
 * Use `create(ComputerAppPolicySchema)` to create a new message.
 */
exports.ComputerAppPolicySchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 3);
/**
 * @generated from enum exa.computer_payload_pb.ComputerAppPolicy.Policy
 */
var ComputerAppPolicy_Policy;
(function (ComputerAppPolicy_Policy) {
    /**
     * @generated from enum value: POLICY_UNSPECIFIED = 0;
     */
    ComputerAppPolicy_Policy[ComputerAppPolicy_Policy["POLICY_UNSPECIFIED"] = 0] = "POLICY_UNSPECIFIED";
    /**
     * Background calls on the app need no consent card; foreground ops on an
     * ALWAYS app require ComputerRequest.foreground_always_bundle_ids (with
     * ComputerHello.foreground_always set and LS foreground consent) and
     * otherwise fail with APP_NEEDS_PERMISSION.
     *
     * @generated from enum value: ALWAYS = 1;
     */
    ComputerAppPolicy_Policy[ComputerAppPolicy_Policy["ALWAYS"] = 1] = "ALWAYS";
    /**
     * Every call on the app is refused (APP_BLOCKED_BY_USER); the Hub and
     * helper enforce it whatever the LS does.
     *
     * @generated from enum value: NEVER = 2;
     */
    ComputerAppPolicy_Policy[ComputerAppPolicy_Policy["NEVER"] = 2] = "NEVER";
})(ComputerAppPolicy_Policy || (exports.ComputerAppPolicy_Policy = ComputerAppPolicy_Policy = {}));
/**
 * Describes the enum exa.computer_payload_pb.ComputerAppPolicy.Policy.
 */
exports.ComputerAppPolicy_PolicySchema = (0, codegenv2_1.enumDesc)(exports.file_computer_payload, 3, 0);
/**
 * Describes the message exa.computer_payload_pb.ComputerAction.
 * Use `create(ComputerActionSchema)` to create a new message.
 */
exports.ComputerActionSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 4);
/**
 * Describes the message exa.computer_payload_pb.ComputerPoint.
 * Use `create(ComputerPointSchema)` to create a new message.
 */
exports.ComputerPointSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 5);
/**
 * Describes the message exa.computer_payload_pb.ComputerVisualHint.
 * Use `create(ComputerVisualHintSchema)` to create a new message.
 */
exports.ComputerVisualHintSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 6);
/**
 * Describes the message exa.computer_payload_pb.ComputerRequest.
 * Use `create(ComputerRequestSchema)` to create a new message.
 */
exports.ComputerRequestSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 7);
/**
 * Describes the message exa.computer_payload_pb.ComputerParkedOp.
 * Use `create(ComputerParkedOpSchema)` to create a new message.
 */
exports.ComputerParkedOpSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 8);
/**
 * @generated from enum exa.computer_payload_pb.ComputerParkedOp.Disposition
 */
var ComputerParkedOp_Disposition;
(function (ComputerParkedOp_Disposition) {
    /**
     * invalid: PARKED_OP_UNAVAILABLE
     *
     * @generated from enum value: DISPOSITION_UNSPECIFIED = 0;
     */
    ComputerParkedOp_Disposition[ComputerParkedOp_Disposition["DISPOSITION_UNSPECIFIED"] = 0] = "DISPOSITION_UNSPECIFIED";
    /**
     * The user's permission answer was allow. The actuator executes the op
     * only if its own confirmation UI recorded the user's approve for this
     * op (display_id); otherwise it discards it and answers
     * CONFIRMATION_NOT_RECORDED (e.g. an allow from a generic or remote
     * surface). Before executing it re-validates the op's fingerprint: pid
     * and process start time, window_id, the element (the same ref
     * resolving to the same AX element, role/subrole/identifier/label
     * hash), and its context (the text to send, the selection, the URL
     * origin); on any drift, or a ref it has since evicted, it answers
     * SCREEN_CHANGED without acting. In a script, the result carries the op
     * in completed_ops with its original seq, plus total_completed_ops and
     * the op counts (the script does not resume).
     *
     * @generated from enum value: EXECUTE = 1;
     */
    ComputerParkedOp_Disposition[ComputerParkedOp_Disposition["EXECUTE"] = 1] = "EXECUTE";
    /**
     * Drop it (the user's Stop, a takeover, the conversation deleted, the LS
     * gave up). Idempotent.
     *
     * @generated from enum value: DISCARD = 2;
     */
    ComputerParkedOp_Disposition[ComputerParkedOp_Disposition["DISCARD"] = 2] = "DISCARD";
    /**
     * The user's permission answer was deny. The actuator applies its own
     * UI's recorded choice: take over (already acted on) answers
     * AGENT_PAUSED; deny, or nothing recorded, discards and answers
     * CONFIRMATION_DECLINED. Never executes. Idempotent.
     *
     * @generated from enum value: DECLINED = 3;
     */
    ComputerParkedOp_Disposition[ComputerParkedOp_Disposition["DECLINED"] = 3] = "DECLINED";
})(ComputerParkedOp_Disposition || (exports.ComputerParkedOp_Disposition = ComputerParkedOp_Disposition = {}));
/**
 * Describes the enum exa.computer_payload_pb.ComputerParkedOp.Disposition.
 */
exports.ComputerParkedOp_DispositionSchema = (0, codegenv2_1.enumDesc)(exports.file_computer_payload, 8, 0);
/**
 * Describes the message exa.computer_payload_pb.ComputerApprovalRequest.
 * Use `create(ComputerApprovalRequestSchema)` to create a new message.
 */
exports.ComputerApprovalRequestSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 9);
/**
 * Describes the message exa.computer_payload_pb.ComputerRect.
 * Use `create(ComputerRectSchema)` to create a new message.
 */
exports.ComputerRectSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 10);
/**
 * Describes the message exa.computer_payload_pb.ComputerUrlPolicy.
 * Use `create(ComputerUrlPolicySchema)` to create a new message.
 */
exports.ComputerUrlPolicySchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 11);
/**
 * Describes the message exa.computer_payload_pb.ComputerBrowserPage.
 * Use `create(ComputerBrowserPageSchema)` to create a new message.
 */
exports.ComputerBrowserPageSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 12);
/**
 * Describes the message exa.computer_payload_pb.ComputerActionResult.
 * Use `create(ComputerActionResultSchema)` to create a new message.
 */
exports.ComputerActionResultSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 13);
/**
 * Describes the message exa.computer_payload_pb.ComputerUnsupported.
 * Use `create(ComputerUnsupportedSchema)` to create a new message.
 */
exports.ComputerUnsupportedSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 14);
/**
 * LINT.IfChange(unsupported_enums)
 *
 * @generated from enum exa.computer_payload_pb.ComputerUnsupported.Reason
 */
var ComputerUnsupported_Reason;
(function (ComputerUnsupported_Reason) {
    /**
     * @generated from enum value: REASON_UNSPECIFIED = 0;
     */
    ComputerUnsupported_Reason[ComputerUnsupported_Reason["REASON_UNSPECIFIED"] = 0] = "REASON_UNSPECIFIED";
    /**
     * No press / select action and no pressable row, cell or child; the
     * background bridge isn't usable here (flag off, not arm64, a private
     * symbol missing).
     *
     * @generated from enum value: NO_AX_ACTION = 1;
     */
    ComputerUnsupported_Reason[ComputerUnsupported_Reason["NO_AX_ACTION"] = 1] = "NO_AX_ACTION";
    /**
     * Only AXShowMenu (a pop-up menu is never opened in the background).
     *
     * @generated from enum value: SHOW_MENU_ONLY = 2;
     */
    ComputerUnsupported_Reason[ComputerUnsupported_Reason["SHOW_MENU_ONLY"] = 2] = "SHOW_MENU_ONLY";
    /**
     * ax_select: the app ignored the selection.
     *
     * @generated from enum value: SELECTION_IGNORED = 3;
     */
    ComputerUnsupported_Reason[ComputerUnsupported_Reason["SELECTION_IGNORED"] = 3] = "SELECTION_IGNORED";
    /**
     * ax_set_value: the value was set; no AXConfirm and no background Return.
     *
     * @generated from enum value: CONFIRM_UNSUPPORTED = 4;
     */
    ComputerUnsupported_Reason[ComputerUnsupported_Reason["CONFIRM_UNSUPPORTED"] = 4] = "CONFIRM_UNSUPPORTED";
    /**
     * Reserved for the bridge's static unavailability if it is ever split
     * out of NO_AX_ACTION.
     *
     * @generated from enum value: BRIDGE_UNAVAILABLE = 5;
     */
    ComputerUnsupported_Reason[ComputerUnsupported_Reason["BRIDGE_UNAVAILABLE"] = 5] = "BRIDGE_UNAVAILABLE";
    /**
     * The bridge isn't verified on this macOS.
     *
     * @generated from enum value: OS_UNTESTED = 6;
     */
    ComputerUnsupported_Reason[ComputerUnsupported_Reason["OS_UNTESTED"] = 6] = "OS_UNTESTED";
    /**
     * The bridge turned itself off this session after a side effect.
     *
     * @generated from enum value: BRIDGE_DEGRADED = 7;
     */
    ComputerUnsupported_Reason[ComputerUnsupported_Reason["BRIDGE_DEGRADED"] = 7] = "BRIDGE_DEGRADED";
    /**
     * The element is in a popover, panel, sheet, dialog or child window (or
     * the app has no standard window).
     *
     * @generated from enum value: NON_STANDARD_WINDOW = 8;
     */
    ComputerUnsupported_Reason[ComputerUnsupported_Reason["NON_STANDARD_WINDOW"] = 8] = "NON_STANDARD_WINDOW";
    /**
     * The element's window can't be identified unambiguously.
     *
     * @generated from enum value: WINDOW_UNIDENTIFIED = 9;
     */
    ComputerUnsupported_Reason[ComputerUnsupported_Reason["WINDOW_UNIDENTIFIED"] = 9] = "WINDOW_UNIDENTIFIED";
    /**
     * A window or sheet of the same app covers the element, or it moved or
     * is gone.
     *
     * @generated from enum value: TARGET_COVERED = 10;
     */
    ComputerUnsupported_Reason[ComputerUnsupported_Reason["TARGET_COVERED"] = 10] = "TARGET_COVERED";
    /**
     * The user is in that app: background input is not for it.
     *
     * @generated from enum value: APP_FRONTMOST = 11;
     */
    ComputerUnsupported_Reason[ComputerUnsupported_Reason["APP_FRONTMOST"] = 11] = "APP_FRONTMOST";
    /**
     * Nobody has used the Mac for a while: a background click or key counts
     * as user activity, so background input pauses.
     *
     * @generated from enum value: USER_IDLE = 12;
     */
    ComputerUnsupported_Reason[ComputerUnsupported_Reason["USER_IDLE"] = 12] = "USER_IDLE";
    /**
     * ax_key: the target didn't get keyboard focus in time.
     *
     * @generated from enum value: NOT_FOCUSED = 13;
     */
    ComputerUnsupported_Reason[ComputerUnsupported_Reason["NOT_FOCUSED"] = 13] = "NOT_FOCUSED";
    /**
     * A password field: the agent never acts on it.
     *
     * @generated from enum value: SECURE_FIELD = 14;
     */
    ComputerUnsupported_Reason[ComputerUnsupported_Reason["SECURE_FIELD"] = 14] = "SECURE_FIELD";
})(ComputerUnsupported_Reason || (exports.ComputerUnsupported_Reason = ComputerUnsupported_Reason = {}));
/**
 * Describes the enum exa.computer_payload_pb.ComputerUnsupported.Reason.
 */
exports.ComputerUnsupported_ReasonSchema = (0, codegenv2_1.enumDesc)(exports.file_computer_payload, 14, 0);
/**
 * @generated from enum exa.computer_payload_pb.ComputerUnsupported.Fallback
 */
var ComputerUnsupported_Fallback;
(function (ComputerUnsupported_Fallback) {
    /**
     * @generated from enum value: FALLBACK_UNSPECIFIED = 0;
     */
    ComputerUnsupported_Fallback[ComputerUnsupported_Fallback["UNSPECIFIED"] = 0] = "UNSPECIFIED";
    /**
     * Nothing the agent can do differently.
     *
     * @generated from enum value: FALLBACK_NONE = 1;
     */
    ComputerUnsupported_Fallback[ComputerUnsupported_Fallback["NONE"] = 1] = "NONE";
    /**
     * The screen changed: take a fresh snapshot and retry.
     *
     * @generated from enum value: FALLBACK_RESNAPSHOT = 2;
     */
    ComputerUnsupported_Fallback[ComputerUnsupported_Fallback["RESNAPSHOT"] = 2] = "RESNAPSHOT";
    /**
     * Another control or the app's menu bar (see the error text).
     *
     * @generated from enum value: FALLBACK_ALTERNATIVE = 3;
     */
    ComputerUnsupported_Fallback[ComputerUnsupported_Fallback["ALTERNATIVE"] = 3] = "ALTERNATIVE";
    /**
     * Foreground click on `ref` (`click_ref`, or `app.clickRef(ref)` in a
     * script, when ComputerHello.foreground_step is set and foreground
     * control is on; otherwise focus_app + display screenshot + click when
     * foreground is on, or ask the user when foreground is off). Only when a
     * foreground click on that element is possible: it has a frame on a
     * display, its app is allowed and not denied, and it is not a password
     * field or a window control.
     *
     * @generated from enum value: FALLBACK_FOREGROUND_STEP = 4;
     */
    ComputerUnsupported_Fallback[ComputerUnsupported_Fallback["FOREGROUND_STEP"] = 4] = "FOREGROUND_STEP";
    /**
     * Ask the user to do this step.
     *
     * @generated from enum value: FALLBACK_ASK_USER = 5;
     */
    ComputerUnsupported_Fallback[ComputerUnsupported_Fallback["ASK_USER"] = 5] = "ASK_USER";
    /**
     * Retry when the user is back (USER_IDLE): nobody is there to consent.
     *
     * @generated from enum value: FALLBACK_WAIT_FOR_USER = 6;
     */
    ComputerUnsupported_Fallback[ComputerUnsupported_Fallback["WAIT_FOR_USER"] = 6] = "WAIT_FOR_USER";
})(ComputerUnsupported_Fallback || (exports.ComputerUnsupported_Fallback = ComputerUnsupported_Fallback = {}));
/**
 * Describes the enum exa.computer_payload_pb.ComputerUnsupported.Fallback.
 */
exports.ComputerUnsupported_FallbackSchema = (0, codegenv2_1.enumDesc)(exports.file_computer_payload, 14, 1);
/**
 * Describes the message exa.computer_payload_pb.ComputerResult.
 * Use `create(ComputerResultSchema)` to create a new message.
 */
exports.ComputerResultSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 15);
/**
 * Describes the message exa.computer_payload_pb.ComputerResolvedApp.
 * Use `create(ComputerResolvedAppSchema)` to create a new message.
 */
exports.ComputerResolvedAppSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 16);
/**
 * @generated from enum exa.computer_payload_pb.ComputerResolvedApp.Status
 */
var ComputerResolvedApp_Status;
(function (ComputerResolvedApp_Status) {
    /**
     * @generated from enum value: STATUS_UNSPECIFIED = 0;
     */
    ComputerResolvedApp_Status[ComputerResolvedApp_Status["STATUS_UNSPECIFIED"] = 0] = "STATUS_UNSPECIFIED";
    /**
     * @generated from enum value: FOUND = 1;
     */
    ComputerResolvedApp_Status[ComputerResolvedApp_Status["FOUND"] = 1] = "FOUND";
    /**
     * @generated from enum value: NOT_FOUND = 2;
     */
    ComputerResolvedApp_Status[ComputerResolvedApp_Status["NOT_FOUND"] = 2] = "NOT_FOUND";
    /**
     * @generated from enum value: DENIED = 3;
     */
    ComputerResolvedApp_Status[ComputerResolvedApp_Status["DENIED"] = 3] = "DENIED";
    /**
     * @generated from enum value: BLOCKED_BY_USER = 4;
     */
    ComputerResolvedApp_Status[ComputerResolvedApp_Status["BLOCKED_BY_USER"] = 4] = "BLOCKED_BY_USER";
    /**
     * @generated from enum value: HOSTED_BY_DENIED = 5;
     */
    ComputerResolvedApp_Status[ComputerResolvedApp_Status["HOSTED_BY_DENIED"] = 5] = "HOSTED_BY_DENIED";
})(ComputerResolvedApp_Status || (exports.ComputerResolvedApp_Status = ComputerResolvedApp_Status = {}));
/**
 * Describes the enum exa.computer_payload_pb.ComputerResolvedApp.Status.
 */
exports.ComputerResolvedApp_StatusSchema = (0, codegenv2_1.enumDesc)(exports.file_computer_payload, 16, 0);
/**
 * Describes the message exa.computer_payload_pb.ComputerRunningAppCandidate.
 * Use `create(ComputerRunningAppCandidateSchema)` to create a new message.
 */
exports.ComputerRunningAppCandidateSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 17);
/**
 * Describes the message exa.computer_payload_pb.ComputerAxDiff.
 * Use `create(ComputerAxDiffSchema)` to create a new message.
 */
exports.ComputerAxDiffSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 18);
/**
 * Describes the message exa.computer_payload_pb.ComputerAxDiffOp.
 * Use `create(ComputerAxDiffOpSchema)` to create a new message.
 */
exports.ComputerAxDiffOpSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 19);
/**
 * @generated from enum exa.computer_payload_pb.ComputerAxDiffOp.Kind
 */
var ComputerAxDiffOp_Kind;
(function (ComputerAxDiffOp_Kind) {
    /**
     * @generated from enum value: KIND_UNSPECIFIED = 0;
     */
    ComputerAxDiffOp_Kind[ComputerAxDiffOp_Kind["KIND_UNSPECIFIED"] = 0] = "KIND_UNSPECIFIED";
    /**
     * a new element
     *
     * @generated from enum value: ADD = 1;
     */
    ComputerAxDiffOp_Kind[ComputerAxDiffOp_Kind["ADD"] = 1] = "ADD";
    /**
     * an element whose description changed
     *
     * @generated from enum value: CHANGE = 2;
     */
    ComputerAxDiffOp_Kind[ComputerAxDiffOp_Kind["CHANGE"] = 2] = "CHANGE";
    /**
     * an element that is gone; its ref is no longer valid
     *
     * @generated from enum value: REMOVE = 3;
     */
    ComputerAxDiffOp_Kind[ComputerAxDiffOp_Kind["REMOVE"] = 3] = "REMOVE";
})(ComputerAxDiffOp_Kind || (exports.ComputerAxDiffOp_Kind = ComputerAxDiffOp_Kind = {}));
/**
 * Describes the enum exa.computer_payload_pb.ComputerAxDiffOp.Kind.
 */
exports.ComputerAxDiffOp_KindSchema = (0, codegenv2_1.enumDesc)(exports.file_computer_payload, 19, 0);
/**
 * Describes the message exa.computer_payload_pb.ComputerConfirmation.
 * Use `create(ComputerConfirmationSchema)` to create a new message.
 */
exports.ComputerConfirmationSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 20);
/**
 * Describes the message exa.computer_payload_pb.ComputerCompletedOp.
 * Use `create(ComputerCompletedOpSchema)` to create a new message.
 */
exports.ComputerCompletedOpSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 21);
/**
 * Describes the message exa.computer_payload_pb.ComputerNamedScreenshot.
 * Use `create(ComputerNamedScreenshotSchema)` to create a new message.
 */
exports.ComputerNamedScreenshotSchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 22);
/**
 * Describes the message exa.computer_payload_pb.ComputerWindowGeometry.
 * Use `create(ComputerWindowGeometrySchema)` to create a new message.
 */
exports.ComputerWindowGeometrySchema = (0, codegenv2_1.messageDesc)(exports.file_computer_payload, 23);
/**
 * @generated from enum exa.computer_payload_pb.ComputerActionType
 */
var ComputerActionType;
(function (ComputerActionType) {
    /**
     * @generated from enum value: COMPUTER_ACTION_TYPE_UNSPECIFIED = 0;
     */
    ComputerActionType[ComputerActionType["UNSPECIFIED"] = 0] = "UNSPECIFIED";
    /**
     * @generated from enum value: COMPUTER_ACTION_TYPE_SCREENSHOT = 1;
     */
    ComputerActionType[ComputerActionType["SCREENSHOT"] = 1] = "SCREENSHOT";
    /**
     * left click
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_CLICK = 2;
     */
    ComputerActionType[ComputerActionType["CLICK"] = 2] = "CLICK";
    /**
     * @generated from enum value: COMPUTER_ACTION_TYPE_DOUBLE_CLICK = 3;
     */
    ComputerActionType[ComputerActionType["DOUBLE_CLICK"] = 3] = "DOUBLE_CLICK";
    /**
     * @generated from enum value: COMPUTER_ACTION_TYPE_RIGHT_CLICK = 4;
     */
    ComputerActionType[ComputerActionType["RIGHT_CLICK"] = 4] = "RIGHT_CLICK";
    /**
     * @generated from enum value: COMPUTER_ACTION_TYPE_MOVE = 5;
     */
    ComputerActionType[ComputerActionType["MOVE"] = 5] = "MOVE";
    /**
     * left-button drag x,y -> to_x,to_y
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_DRAG = 6;
     */
    ComputerActionType[ComputerActionType["DRAG"] = 6] = "DRAG";
    /**
     * unicode text; "\n" = Return
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_TYPE = 7;
     */
    ComputerActionType[ComputerActionType["TYPE"] = 7] = "TYPE";
    /**
     * key combo, e.g. "cmd+shift+t"
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_KEY = 8;
     */
    ComputerActionType[ComputerActionType["KEY"] = 8] = "KEY";
    /**
     * at x,y (or current pointer if has_point=false)
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_SCROLL = 9;
     */
    ComputerActionType[ComputerActionType["SCROLL"] = 9] = "SCROLL";
    /**
     * @generated from enum value: COMPUTER_ACTION_TYPE_WAIT = 10;
     */
    ComputerActionType[ComputerActionType["WAIT"] = 10] = "WAIT";
    /**
     * activate, launching if needed
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_FOCUS_APP = 11;
     */
    ComputerActionType[ComputerActionType["FOCUS_APP"] = 11] = "FOCUS_APP";
    /**
     * Background actions (app_confinement_version >= 3). They never activate an
     * app, move the cursor or post HID events: they use the app's
     * accessibility (AX) tree and window-scoped capture, so the user keeps
     * working. Every AX call is confined like input (deny list,
     * allowed_bundle_ids, R3 for browsers), re-checked on the element's pid.
     *
     * attach or launch app without activating it
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_BIND_APP = 12;
     */
    ComputerActionType[ComputerActionType["BIND_APP"] = 12] = "BIND_APP";
    /**
     * app's AX tree as text with refs
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_AX_SNAPSHOT = 13;
     */
    ComputerActionType[ComputerActionType["AX_SNAPSHOT"] = 13] = "AX_SNAPSHOT";
    /**
     * press the element ref
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_AX_PRESS = 14;
     */
    ComputerActionType[ComputerActionType["AX_PRESS"] = 14] = "AX_PRESS";
    /**
     * set ref's value to text
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_AX_SET_VALUE = 15;
     */
    ComputerActionType[ComputerActionType["AX_SET_VALUE"] = 15] = "AX_SET_VALUE";
    /**
     * select ref (row, tab, item)
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_AX_SELECT = 16;
     */
    ComputerActionType[ComputerActionType["AX_SELECT"] = 16] = "AX_SELECT";
    /**
     * scroll ref's scroll area
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_AX_SCROLL = 17;
     */
    ComputerActionType[ComputerActionType["AX_SCROLL"] = 17] = "AX_SCROLL";
    /**
     * capture app's window only
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_WINDOW_SCREENSHOT = 18;
     */
    ComputerActionType[ComputerActionType["WINDOW_SCREENSHOT"] = 18] = "WINDOW_SCREENSHOT";
    /**
     * Key combo (keys) to the window of the element ref, sent only to an
     * actuator whose ComputerHello has background_keys: no activation, no
     * cursor move, no raise; the element takes AX focus first. keys uses
     * KEY's grammar with a closed allowlist (anything else: KEY_DENIED). Gated
     * (P0-1B) like KEY, on the element's facts. Unavailable:
     * ACTION_NOT_SUPPORTED with a reason.
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_AX_KEY = 19;
     */
    ComputerActionType[ComputerActionType["AX_KEY"] = 19] = "AX_KEY";
    /**
     * Foreground click on the element ref (no x/y): the actuator verifies
     * the ref, brings its app forward and clicks the element's centre. A plain
     * foreground action (like CLICK, under control_desktop consent and the
     * pointer lock), offered only when foreground control is on and
     * ComputerHello.foreground_step is set.
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_CLICK_REF = 20;
     */
    ComputerActionType[ComputerActionType["CLICK_REF"] = 20] = "CLICK_REF";
    /**
     * Plain Unicode text (text) typed directly into a background app's window,
     * sent only to an actuator whose ComputerHello has background_type: no
     * activation, no cursor move, no raise. Focuses ref first if supplied;
     * otherwise types into the focused element of window_id (or app's main
     * window). Refuses AXSecureTextField fail-closed (SECURE_FIELD, fallback
     * ASK_USER), refuses control characters (\r, \n, \t, etc.; use AX_KEY for
     * return/tab/escape), refuses when the app is user-frontmost (APP_FRONTMOST),
     * and participates in P0-1B confirmation gating (Layer 1 & Layer 2) like
     * AX_SET_VALUE and AX_KEY.
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_AX_TYPE = 21;
     */
    ComputerActionType[ComputerActionType["AX_TYPE"] = 21] = "AX_TYPE";
    /**
     * Left-button triple-click (only with ComputerHello.extended_window_pointer;
     * display-scoped in foreground, or window-scoped with window_id != 0 and
     * background-eligible with ComputerHello.background_window_pointer).
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_TRIPLE_CLICK = 22;
     */
    ComputerActionType[ComputerActionType["TRIPLE_CLICK"] = 22] = "TRIPLE_CLICK";
    /**
     * Middle-button click (only with ComputerHello.extended_window_pointer;
     * display-scoped in foreground, or window-scoped with window_id != 0 and
     * background-eligible with ComputerHello.background_window_pointer).
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_MIDDLE_CLICK = 23;
     */
    ComputerActionType[ComputerActionType["MIDDLE_CLICK"] = 23] = "MIDDLE_CLICK";
    /**
     * Open an existing non-executable local document file (file_path) in app in
     * the background without activating it (only with
     * ComputerHello.background_open_file; app_confinement_version >= 3). Attaches
     * or launches app without activation, enforces app consent/policy (refusing
     * hard-denied apps, NEVER policies, and com.apple.finder), validates
     * file_path as a safe local document, and sets resolved_bundle_id on
     * ComputerActionResult.
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_OPEN_FILE = 24;
     */
    ComputerActionType[ComputerActionType["OPEN_FILE"] = 24] = "OPEN_FILE";
    /**
     * Traverse app's menu bar by menu_path (2..8 non-empty titles of 1..128
     * UTF-8 bytes, e.g. ["Tools", "Annotate", "Rectangle"]) and activate the
     * leaf menu item in the background without activating app (only with
     * ComputerHello.ax_menu; app_confinement_version >= 3), subject to app
     * confinement and SensitiveGate confirmation.
     *
     * @generated from enum value: COMPUTER_ACTION_TYPE_MENU = 25;
     */
    ComputerActionType[ComputerActionType["MENU"] = 25] = "MENU";
})(ComputerActionType || (exports.ComputerActionType = ComputerActionType = {}));
/**
 * Describes the enum exa.computer_payload_pb.ComputerActionType.
 */
exports.ComputerActionTypeSchema = (0, codegenv2_1.enumDesc)(exports.file_computer_payload, 0);
/**
 * @generated from enum exa.computer_payload_pb.ComputerPageVerdict
 */
var ComputerPageVerdict;
(function (ComputerPageVerdict) {
    /**
     * @generated from enum value: COMPUTER_PAGE_VERDICT_UNSPECIFIED = 0;
     */
    ComputerPageVerdict[ComputerPageVerdict["UNSPECIFIED"] = 0] = "UNSPECIFIED";
    /**
     * @generated from enum value: COMPUTER_PAGE_VERDICT_ALLOWED = 1;
     */
    ComputerPageVerdict[ComputerPageVerdict["ALLOWED"] = 1] = "ALLOWED";
    /**
     * about:blank, new tab, start page
     *
     * @generated from enum value: COMPUTER_PAGE_VERDICT_NEUTRAL = 2;
     */
    ComputerPageVerdict[ComputerPageVerdict["NEUTRAL"] = 2] = "NEUTRAL";
    /**
     * refused because enforce is set
     *
     * @generated from enum value: COMPUTER_PAGE_VERDICT_NEEDS_PERMISSION = 3;
     */
    ComputerPageVerdict[ComputerPageVerdict["NEEDS_PERMISSION"] = 3] = "NEEDS_PERMISSION";
    /**
     * the window's URL can't be verified
     *
     * @generated from enum value: COMPUTER_PAGE_VERDICT_UNREADABLE = 5;
     */
    ComputerPageVerdict[ComputerPageVerdict["UNREADABLE"] = 5] = "UNREADABLE";
    /**
     * compliance hard deny
     *
     * @generated from enum value: COMPUTER_PAGE_VERDICT_POLICY_BLOCKED = 6;
     */
    ComputerPageVerdict[ComputerPageVerdict["POLICY_BLOCKED"] = 6] = "POLICY_BLOCKED";
})(ComputerPageVerdict || (exports.ComputerPageVerdict = ComputerPageVerdict = {}));
/**
 * Describes the enum exa.computer_payload_pb.ComputerPageVerdict.
 */
exports.ComputerPageVerdictSchema = (0, codegenv2_1.enumDesc)(exports.file_computer_payload, 1);
