import assert from "node:assert/strict";
import {
	childPlugins,
	flattenPlugins,
	presetRow,
	readComposition,
} from "./composition.ts";

const localOnlyDisabled = new Set([
	"tool-subagent-codex",
	"tool-subagent-claude-code",
	"tool-ralph",
]);
const upstreamDisabledLocally = new Set([
	"tool-schedule",
	"tool-document",
	"tool-plugin-manager",
]);

const source = process.argv[2];
if (!source) {
	console.error(
		"Usage: npm run check:upstream -- <absolute path to shipped ptc.patch.yml>",
	);
	process.exitCode = 1;
} else {
	const baseline = presetRow(await readComposition(source));
	const local = presetRow(
		await readComposition(new URL("../cordis.patch.yml", import.meta.url)),
	);
	assert.equal(baseline.config.id, "ptc");
	assert.equal(local.config.id, "ptc-orchestrator");
	const localPlugins = flattenPlugins(local.config.plugins);
	for (const id of localOnlyDisabled) {
		assert.equal(
			localPlugins.find((plugin) => plugin.id === id)?.disabled,
			true,
			id,
		);
	}
	const expected = baseline.config.plugins.map((plugin) => {
		if (upstreamDisabledLocally.has(plugin.id)) {
			return { ...plugin, disabled: true };
		}
		if (plugin.id === "delegation") {
			return {
				...plugin,
				config: childPlugins(plugin).map((entry) =>
					entry.id === "tool-subagent-control"
						? { ...entry, config: { interrupt: true } }
						: entry,
				),
			};
		}
		return plugin;
	});
	const actual = local.config.plugins
		.filter((plugin) => plugin.id !== "ida-only")
		.map((plugin) =>
			plugin.id === "delegation"
				? {
						...plugin,
						config: childPlugins(plugin).filter(
							(entry) => !localOnlyDisabled.has(entry.id),
						),
					}
				: plugin,
		);
	assert.deepEqual(actual, expected);
	console.log(
		"PASS: PTC baseline matches upstream with the explicit local policy differences",
	);
}
