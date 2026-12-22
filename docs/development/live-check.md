# Live check

The [live check workflow](../../.github/workflows/live-check.yml) checks the live site and its API
between two deploys, so that an outage of Cloudflare Pages, of the Worker route or of D1 does not
wait for a visitor. It runs every hour at minute 17, on demand (the Run workflow button of its
page in the Actions tab, or `gh workflow run live-check.yml`), and on the pull requests that change
it. Its job, Live check, needs no install:

1. runs `node --run test:live-check`;
2. runs `node --run check:live-site`, which requests each route of `CHECKS` in
   [`tools/live-check/constants.mjs`](../../tools/live-check/constants.mjs) on
   [pedalboards.issoufi.fr](https://pedalboards.issoufi.fr), prints one line per route and fails
   when one of them does not answer as expected:

| Route | Expected answer |
| --- | --- |
| `/`, `/plugins`, `/plugin/abgate` | HTTP 200 and an HTML page with a `<title>` |
| `/api/plugins?page=1&pagesize=10` | HTTP 200 and JSON whose `data` is an array |
| `/api/plugins/count` | HTTP 200 and JSON whose `data` is a number above 0 |
| `/api/plugin/abgate` | HTTP 200 and JSON whose `data` is an object |
| `/api/plugin/does-not-exist` | HTTP 404 |

- A route that fails gets two more attempts, 5 seconds apart, as `curl --retry 2` would, so that
  an outage of a few seconds does not fail the run. Each attempt waits 15 seconds at most.
- GitHub emails a failed scheduled run to the last person who changed its `cron` line, the
  owner, unless the notification settings of that account turn off the emails of Actions.
- GitHub turns off the scheduled workflows of a public repository after 60 days without any
  activity in it. The Enable workflow button of its page in the Actions tab turns it back on.
- To check another route, add it to `CHECKS`; the tests of `tools/live-check` check that each
  route appears once and that its expectation is known.
