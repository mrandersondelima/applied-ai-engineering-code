import { UIResourceRenderer } from '@mcp-ui/client';

function ToolResult({ resource }: { resource: any }) {
  return (
    <UIResourceRenderer
      resource={resource}
      onUIAction={async (action) => {
        if (action.type === 'tool') {
          // NEVER run blindly: validate, ask for user confirmation, and apply the same authorization rules
          return confirmAndRun(action.payload.toolName, action.payload.params);
        }
      }}
    />
  );
}
