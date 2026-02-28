# Negentropy Design MCP Server

This server integrates Google Stitch with Negentropy AI to provide AI-powered design capabilities.

## Setup Instructions

> [!IMPORTANT]
> **Authentication Required**: You must authenticate with Google Cloud to use this server.

1.  **Install Dependencies**:
    ```bash
    npm install
    ```

2.  **Authenticate and Configure**:
    Run the following command to log in with your Google account and select your Google Cloud Project:
    ```bash
    npm run setup
    ```
    Follow the interactive prompts in the terminal.

3.  **Start the Server**:
    After setup is complete, you can start the server (if needed as a standalone process, though the setup might generate a config for your MCP client directly).
    ```bash
    npm start
    ```
