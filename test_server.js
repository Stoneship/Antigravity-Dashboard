import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import fs from 'fs';

(async () => {
    console.log("1. Starting NotebookLM MCP");
    const transport = new StdioClientTransport({
      command: "notebooklm-mcp", 
      args: []
    });

    const client = new Client(
      { name: "test-client", version: "1.0.0" },
      { capabilities: {} }
    );
    
    await client.connect(transport);
    console.log("2. Connected to MCP!");

    let promptSystem = fs.readFileSync('revenue_system.md', 'utf-8');
    console.log("3. Extracted promptSystem, length: ", promptSystem.length);

    console.log("4. Calling notebook_query...");
    try {
        const revenueResult = await client.callTool({
            name: "notebook_query",
            arguments: {
                notebook_id: "0b44481a-4f6d-4e7f-9e23-9ae4ab346a57",
                query: `${promptSystem}\n\n위 요구사항에 맞춰 데이터를 JSON으로 추출해줘.`,
                timeout: 300
            }
        }, undefined, { timeout: 300000 });
        
        console.log("5. Query Success!");
        fs.writeFileSync('test_server_output.json', revenueResult.content[0].text);
    } catch(err) {
        console.error("6. Error: ", err);
    }

    console.log("7. Closing transport");
    transport.close();
    process.exit(0);
})();
