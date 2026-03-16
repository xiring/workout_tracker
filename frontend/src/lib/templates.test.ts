import { describe, it, expect, beforeEach } from "vitest";
import {
  getTemplates,
  saveTemplate,
  deleteTemplate,
  updateTemplate,
} from "./templates";

describe("templates", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns empty array when no templates", () => {
    expect(getTemplates()).toEqual([]);
  });

  it("saves and retrieves template", () => {
    const template = saveTemplate({
      name: "Push Day",
      sets: [
        {
          exercise_id: 1,
          exercise_name: "Bench Press",
          weight: 50,
          reps: 10,
          duration_seconds: null,
        },
      ],
    });
    expect(template.id).toBeDefined();
    expect(template.name).toBe("Push Day");
    expect(template.sets).toHaveLength(1);
    expect(template.createdAt).toBeDefined();

    const all = getTemplates();
    expect(all).toHaveLength(1);
    expect(all[0].name).toBe("Push Day");
  });

  it("deletes template", () => {
    const t = saveTemplate({ name: "Test", sets: [] });
    expect(getTemplates()).toHaveLength(1);
    deleteTemplate(t.id);
    expect(getTemplates()).toHaveLength(0);
  });

  it("updates template name", () => {
    const t = saveTemplate({ name: "Original", sets: [] });
    const updated = updateTemplate(t.id, { name: "Renamed" });
    expect(updated?.name).toBe("Renamed");
    expect(getTemplates()[0].name).toBe("Renamed");
  });

  it("returns null when updating non-existent template", () => {
    const result = updateTemplate("non-existent", { name: "New" });
    expect(result).toBeNull();
  });
});
