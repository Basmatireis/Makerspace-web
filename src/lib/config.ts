// Settings come from the environment at start, so one image runs on staging and production.
const origin = (name: string, fallback: string) => (process.env[name] || fallback).replace(/\/+$/, '');

export const config = {
  /** Where the server reaches the API of Makerspace Core, without /api/v1. */
  coreUrl: origin('CORE_URL', 'http://127.0.0.1:4400'),
  /** Where people open Makerspace Core. */
  appUrl: origin('CORE_APP_URL', 'https://app.makerspace.htugraz.at'),
  /** The public address of this website. */
  websiteUrl: origin('WEBSITE_URL', 'http://localhost:4321'),
  /** Key from Makerspace Core (Website > Connection). Without it nobody can sign in here. */
  websiteKey: process.env.WEBSITE_KEY ?? '',
  /** How many proxies in front of this server add to X-Forwarded-For. */
  proxies: Number.parseInt(process.env.TRUSTED_PROXIES ?? '0', 10) || 0,
};

/** The current time. WEBSITE_TEST_NOW fixes it for tests. */
export const now = () => (process.env.WEBSITE_TEST_NOW ? new Date(process.env.WEBSITE_TEST_NOW) : new Date());
