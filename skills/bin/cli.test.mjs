import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { discoverSkills } from "./cli.mjs";

test("discoverSkills discovers both team and upstream skills", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "skills-cli-test-"));
  try {
    fs.mkdirSync(path.join(tmpRoot, "my-team-skill"), { recursive: true });
    fs.writeFileSync(
      path.join(tmpRoot, "my-team-skill", "SKILL.md"),
      "---\nname: my-team-skill\ndescription: Team skill desc\n---\n"
    );
    fs.mkdirSync(path.join(tmpRoot, "upstream", "ext-skill"), { recursive: true });
    fs.writeFileSync(
      path.join(tmpRoot, "upstream", "ext-skill", "SKILL.md"),
      "---\nname: ext-skill\ndescription: Upstream skill desc\n---\n"
    );

    const skills = discoverSkills(tmpRoot);
    assert.deepEqual(
      skills.map((s) => ({ name: s.name, source: s.source, description: s.description })),
      [
        { name: "ext-skill", source: "upstream", description: "Upstream skill desc" },
        { name: "my-team-skill", source: "team", description: "Team skill desc" },
      ]
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
