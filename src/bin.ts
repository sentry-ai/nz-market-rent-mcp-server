#!/usr/bin/env node
// `nz-market-rent-mcp-server`: the MBIE Market Rent MCP server on stdio.
// stdout carries the protocol, so everything else goes to stderr.

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createMarketRentServer } from './server.js';

if (process.argv.length > 2) {
  console.error('Usage: nz-market-rent-mcp-server    run the MCP server on stdio (set MBIE_MARKET_RENT_KEY in its environment)');
  process.exitCode = 1;
} else {
  await createMarketRentServer().connect(new StdioServerTransport());
}
