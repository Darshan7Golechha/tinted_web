import { describe, it, expect, vi, beforeEach } from "vitest";
import { ClearAllNotifications } from "./ClearAllNotifications";
import { NotificationRepository } from "@/domain/notifications/repositories/NotificationRepository";

describe("ClearAllNotifications UseCase", () => {
  let useCase: ClearAllNotifications;
  let mockRepo: NotificationRepository;

  beforeEach(() => {
    mockRepo = {
      clearAll: vi.fn(),
    } as unknown as NotificationRepository;

    useCase = new ClearAllNotifications(mockRepo);
  });

  it("should clear all notifications for a user", async () => {
    vi.mocked(mockRepo.clearAll).mockResolvedValue(undefined);

    await useCase.execute({
      userId: "user-1",
    });

    expect(mockRepo.clearAll).toHaveBeenCalledWith("user-1");
  });
});
