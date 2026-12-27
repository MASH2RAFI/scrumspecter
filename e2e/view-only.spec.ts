import { expect, test } from "@playwright/test";

import { createProject, createTask, createWorkspace, getMembers, registerUser, signInBrowser } from "./helpers";

// With no connection the app only shows (components/offline-support.tsx): no field takes text, no button acts, nothing is sent
for (const phone of [false, true]) {
    test(`offline is view only (${phone ? "phone, touch" : "desktop"})`, async ({ browser, baseURL }) => {
        test.setTimeout(120_000);
        const user = await registerUser(baseURL!, "View Vera");
        const workspace = await createWorkspace(user.api, "View WS");
        const project = await createProject(user.api, workspace.$id, "View project");
        const [me] = await getMembers(user.api, workspace.$id);
        expect((await createTask(user.api, { workspaceId: workspace.$id, projectId: project.$id, name: "View task", assigneeId: me.$id })).status()).toBe(200);

        const context = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
        const page = await context.newPage();
        await signInBrowser(page, user, baseURL!);
        await page.goto(`/workspaces/${workspace.$id}/tasks?task-view=table`, { timeout: 90_000 });
        await expect(page.getByRole("main").getByText("View task").first()).toBeVisible({ timeout: 30_000 });
        const search = page.getByPlaceholder(/search/i).first();
        const create = page.getByRole("button", { name: /^New$|new task/i }).first();
        const press = (target: typeof create) => phone ? target.tap({ force: true }) : target.click({ force: true });
        await expect(create).toBeVisible();

        await context.setOffline(true);
        await expect(page.locator("[data-sonner-toast]").filter({ hasText: "View only" })).toBeVisible();
        const sent: string[] = [];
        page.on("request", (request) => { if (request.method() !== "GET") sent.push(request.url()); });
        await press(create);
        await press(search);
        await page.keyboard.type("abc");
        await press(page.getByRole("main").getByText("View task").first());
        await page.waitForTimeout(1_000);
        await expect(page.getByRole("dialog")).toHaveCount(0);
        await expect(search).toHaveValue("");
        expect(sent).toEqual([]);

        if (phone) {
            // The menu still opens, to move between pages
            await page.getByRole("button", { name: "Open menu" }).tap();
            await expect(page.getByRole("dialog")).toBeVisible();
            await page.keyboard.press("Escape");
            await expect(page.getByRole("dialog")).toHaveCount(0);
        }

        // Back online, everything answers again
        await context.setOffline(false);
        await press(create);
        await expect(page.getByRole("dialog")).toBeVisible({ timeout: 30_000 });
        await context.close();
    });
}
