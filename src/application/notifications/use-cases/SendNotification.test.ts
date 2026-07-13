import { describe, it, expect, vi, beforeEach } from "vitest";
import { SendNotification } from "./SendNotification";
import { NotificationDispatchService } from "@/domain/notifications/services/NotificationDispatchService";
import { Notification } from "@/domain/notifications/entities/Notification";

describe("SendNotification UseCase", () => {
  let useCase: SendNotification;
  let mockDispatchService: NotificationDispatchService;

  const mockNotification: Notification = {
    id: "notif-1",
    userId: "user-1",
    type: "order_placed",
    title: "Order Placed",
    body: "Your order has been placed successfully.",
    link: "/orders/1",
    isRead: false,
    metadata: null,
    createdAt: new Date(),
  };

  beforeEach(() => {
    mockDispatchService = {
      dispatch: vi.fn(),
    } as unknown as NotificationDispatchService;

    useCase = new SendNotification(mockDispatchService);
  });

  it("should dispatch a notification successfully", async () => {
    vi.mocked(mockDispatchService.dispatch).mockResolvedValue(mockNotification);

    const result = await useCase.execute({
      userId: "user-1",
      type: "order_placed",
      title: "Order Placed",
      body: "Your order has been placed successfully.",
      link: "/orders/1",
      metadata: undefined,
    });

    expect(mockDispatchService.dispatch).toHaveBeenCalledWith(
      "user-1",
      "order_placed",
      "Order Placed",
      "Your order has been placed successfully.",
      "/orders/1",
      undefined
    );
    expect(result).toEqual(mockNotification);
  });
});
