import type { Context } from "@deepseek-ai/cordis";
import type { ScopeKey } from "@deepseek-ai/dsh-scope";

export function listTools(
	tools: Context["tools"] & {
		schemas?: (scope?: ScopeKey) => readonly { name: string }[];
	},
	scope?: ScopeKey,
) {
	return tools.schemas?.(scope) ?? tools.getAll(scope);
}
