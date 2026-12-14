# NZ Market Rent MCP server: connect Claude to MBIE tenancy bond rent data

[![sentry-ai/nz-market-rent-mcp-server MCP server](https://glama.ai/mcp/servers/sentry-ai/nz-market-rent-mcp-server/badges/score.svg)](https://glama.ai/mcp/servers/sentry-ai/nz-market-rent-mcp-server)

A read-only [Model Context Protocol](https://modelcontextprotocol.io) (MCP) server that lets Claude, or any other MCP client, look up New Zealand market rents from the Market Rent API published by MBIE Tenancy Services. It is for property managers, landlords, tenants and analysts who want the weekly median, lower and upper quartile and mean rent from lodged bonds, by suburb, district or region, dwelling type and number of bedrooms. It runs on your own machine with your own MBIE subscription key.

> **Status: beta.** Ported from code that runs in production, and tested here against mocked responses. Not yet verified against a live account from this repository. Please open an issue if something does not match the vendor's API.

**Guide:** [NZ market rent data in Claude](https://sentrysolutions.ai/claude-connectors/nz-market-rent) on the Sentry AI site, with set-up steps, example questions and limits.

## What you can ask

- "What is the market rent for a three-bedroom house in Titirangi South?"
- "Is $650 a week above the upper quartile for two-bedroom flats in Riccarton?"
- "Compare median rents for one-bedroom apartments in Wellington City and Auckland over the last 12 months."
- "How many new bonds is that median based on? Is the sample big enough to rely on?"
- "What was the median rent for houses in the Waikato region a year ago compared with now?"
- "Give me the lower quartile, median and upper quartile for four-bedroom houses in Tauranga for a rent review."

## Tools

One tool, read only.

| Tool | What it returns |
|---|---|
| `market_rent` | Weekly rent statistics from new bonds lodged over a period (6 months by default, up to 24), for one suburb, district or region: median, lower quartile, upper quartile and mean in dollars, the number of bonds lodged and active, by dwelling type and bedrooms. Rows with a thin sample are flagged. A name that matches several areas returns the candidates, or pools them into one figure on request. |

Arguments: `area` (a name or a Stats NZ area code), `level` (`suburb`, `district` or `region`), `dwellingType` (`House`, `Flat`, `Apartment`, `Room`, `Boarding House`), `bedrooms` (`1`, `2`, `3`, `4`, `5+`), `pool`, `months` and `periodEnding` (`YYYY-MM`).

## Quick start

You need Node.js 22 or later. The package is not on npm yet, so build it from this repository.

1. **Get a subscription key from MBIE.** The Market Rent API is offered through MBIE's API portal on business.govt.nz (at the time of writing, the product page is <https://portal.api.business.govt.nz/api/market-rent>). Sign in, subscribe to the Market Rent API and copy your subscription key. MBIE may ask for more information before approving a subscription: see the portal's own documentation.
2. **Build the server.**

   ```sh
   git clone https://github.com/sentry-ai/nz-market-rent-mcp-server.git
   cd nz-market-rent-mcp-server
   npm install
   npm run build
   ```

   The server is then the script at `dist/bin.js`. Use the full path to it in the steps below.
3. **Add the server to your MCP client.**

### Claude Desktop

Open Settings, then Developer, then Edit Config, and add the server to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "mbie-market-rent": {
      "command": "node",
      "args": ["/full/path/to/nz-market-rent-mcp-server/dist/bin.js"],
      "env": {
        "MBIE_MARKET_RENT_KEY": "your-subscription-key"
      }
    }
  }
}
```

Restart Claude Desktop.

### Claude Code

```sh
claude mcp add mbie-market-rent \
  -e MBIE_MARKET_RENT_KEY=your-subscription-key \
  -- node /full/path/to/nz-market-rent-mcp-server/dist/bin.js
```

Add `--scope user` to make it available in every project. `claude mcp list` shows whether it connected.

### Other MCP clients

Any client that can start a stdio MCP server works: the command is `node`, the one argument is the path to `dist/bin.js`, and the configuration is environment variables.

## Configuration

| Variable | Required | What it does |
|---|---|---|
| `MBIE_MARKET_RENT_KEY` | Yes | Your subscription key. It is sent in the `Ocp-Apim-Subscription-Key` header to the API and nowhere else. |
| `MBIE_MARKET_RENT_BASE` | No | The API base address. Default `https://api.business.govt.nz/gateway/tenancy-services/market-rent/v2`. |

## Limits and what it does not do

- **An indication only.** MBIE publishes these figures as an indication only: they should not be used to determine the market rent of a particular property.
- **One area at a time.** Every query names a suburb, district or region. Whole-country queries are slow or fail at MBIE's end, so the tool never sends one.
- **Two months behind.** The latest month the API serves is two months before the current one. A later `periodEnding` is replaced with the latest available and the answer says so.
- **Thin samples.** MBIE withholds figures for small samples. Rows with fewer than 5 new bonds, or with a withheld median, are marked `thinSample`: widen the area, pool, add months or drop the bedroom filter before relying on them.
- **Area names follow Stats NZ.** Suburbs are Stats NZ statistical areas, so one everyday suburb name can match several areas ("Riccarton East", "Riccarton West" and so on). The tool lists the candidates, or combines them with `pool: true`. The area list is bundled with the package and does not update itself.
- **Bonds, not listings.** The figures reflect tenancies where a bond was lodged. They are a guide to the market, not a valuation and not asking rents.
- **Timing and retries.** A query times out after 15 seconds. A `429` or a server error is retried once. Answers are held in memory for six hours, so repeating a question does not call MBIE again.
- **Read only.** The API is statistics only. There is nothing to write.

## Privacy and security

- **Read only.** The one tool is a read and is annotated `readOnlyHint: true`.
- **Aggregate statistics only.** The API returns aggregate statistics. No tenant, landlord, address or individual bond is ever returned.
- **Your key stays on your machine.** The subscription key is read from an environment variable and sent to MBIE's API and nowhere else. The server stores nothing on disk.
- **No telemetry.** The server does not phone home. Each query writes one line to stderr with the area codes, the HTTP status and the duration. It never logs the key.
- **What your MCP client sees.** Answers go to the MCP client you connected (for example Claude) and are handled under your agreement with that provider.

Found a security problem? Please contact Sentry AI through [sentrysolutions.ai](https://sentrysolutions.ai) before opening a public issue.

## FAQ

### Do I need an API key for NZ market rent data?

Yes. The Market Rent API needs a subscription key from MBIE's API portal on business.govt.nz. You supply your own key: none is bundled with this server.

### Does this work with Claude Desktop and Claude Code?

Yes. It is a stdio MCP server, so it works with Claude Desktop, Claude Code and any other MCP client that can start one. The set-up for each is under Quick start.

### Can it change anything at MBIE or Tenancy Services?

No. The API is statistics only and the one tool is a read. There is nothing to write.

### Where is my subscription key stored?

Only in the environment variable you set in your MCP client's configuration. The server stores nothing on disk and never logs the key.

### Can I use these figures to set the rent for a particular property?

MBIE publishes the figures as an indication only, and they should not be used to determine the market rent of a particular property. They reflect lodged bonds, not asking rents, and are not a valuation.

## Development

```sh
npm run typecheck
npm test
npm run build
```

Tests run against mocked HTTP: no test calls MBIE.

## Try it on Glama

This server is listed on [Glama](https://glama.ai/mcp/servers/sentry-ai/nz-market-rent-mcp-server), where you can browse its tools, check its quality score and test it online with the [MCP Inspector](https://glama.ai/mcp/inspector) before you install it.

## Other connectors from Sentry AI

This is one of a set of read-only MCP connectors for business software. The index is at <https://github.com/sentry-ai/mcp-connectors>.

## Unofficial

This is independent software by [Sentry AI](https://sentrysolutions.ai). It is not affiliated with, endorsed by or supported by the Ministry of Business, Innovation and Employment (MBIE), Tenancy Services or Anthropic. The data belongs to its publishers, and use of the Market Rent API is subject to MBIE's own terms. Area names and codes are sourced from Stats NZ geographic classifications. MBIE publishes these figures as an indication only: they should not be used to determine the market rent of a particular property.

## Who maintains this

[Sentry AI](https://sentrysolutions.ai) (Sentry AI Solutions Limited, New Zealand) builds and maintains this connector. We help businesses put Claude to work on their own systems. Released under the [MIT licence](LICENSE).
