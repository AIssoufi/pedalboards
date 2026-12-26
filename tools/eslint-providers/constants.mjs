/**
 * The modules of each outside provider, by provider: its SDK, its command line and the modules of
 * its runtime. Each list also names the usual packages that the repository does not install yet, so
 * that the first import of one is a choice and not an accident.
 */
export const PROVIDER_MODULES = {
  /** Cloudflare Workers, Pages, D1 and R2 (decision 0005). */
  hosting: /^(cloudflare:|(cloudflare|wrangler|miniflare)(\/|$)|@cloudflare\/)/,
  /** Better Auth, with GitHub and Google (decision 0017). */
  signIn: /^(better-auth|@better-auth|octokit|@octokit|google-auth-library|@react-oauth)(\/|$)/,
  /** Resend (decision 0027). */
  emails: /^@?resend(\/|$)/,
  /** Turnstile (decision 0028), in a package of any name, never in a file of ours. */
  robotCheck: /^(@[^/.]+\/)?[^/.]*turnstile[^/.]*(\/|$)/,
};

/** What the core service uses in place of a module of each provider. */
export const CORE_SERVICE_MESSAGES = {
  hosting:
    'The modules of Cloudflare stay in src/index.js and src/local.js, which hand the database, ' +
    'the bucket and the settings to the rest: take them as parameters (decision 0005).',
  signIn:
    'Better Auth stays in src/auth.js and src/routes/auth.js. Read the signed-in member with ' +
    'createSessionCheck of src/session.js (decision 0017).',
  emails:
    'Send an email with the SendEmail function that src/email.js describes; only its ' +
    'createResendSender knows Resend (decision 0027).',
  robotCheck:
    'The captcha plugin of src/auth.js checks the answer of Turnstile on the server ' +
    '(decision 0028).',
};

/** What the frontend and the CMS use in place of a module of each provider. */
export const APP_MESSAGES = {
  hosting:
    'An app knows nothing of its host: read and write the data through the API, with the ' +
    'functions of src/services or src/helpers (decision 0005).',
  signIn:
    'An app signs in through the API of the core service: use the functions of src/services ' +
    '(decision 0017).',
  emails:
    'The core service alone sends emails, with the SendEmail function of its src/email.js ' +
    '(decision 0027).',
  robotCheck:
    'Use the hook src/hooks/useTurnstile of the frontend, over its src/utils/turnstile ' +
    '(decision 0028).',
};
