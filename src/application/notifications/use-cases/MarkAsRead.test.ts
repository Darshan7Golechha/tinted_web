import { describe, it, expect, vi, beforeEach } from "vitest";
import { MarkAsRead } from "./MarkAsRead";
import { NotificationRepository } from "@/domain/notifications/repositories/NotificationRepository";

describe("MarkAsRead UseCase", () => {
  let useCase: MarkAsRead;
  let mockRepo: NotificationRepository;

  beforeEach(() => {
    mockRepo = {
      markAsRead: vi.fn(),
    } as unknown as NotificationRepository;

    useCase = new MarkAsRead(mockRepo);
  });

  it("should mark a notification as read", async () => {
    vi.mocked(mockRepo.markAsRead).mockResolvedValue(undefined);

    await useCase.execute({
      id: "notif-1",
      userId: "user-1",
    });

    expect(mockRepo.markAsRead).toHaveBeenCalledWith("notif-1", "user-1");
  });
});
