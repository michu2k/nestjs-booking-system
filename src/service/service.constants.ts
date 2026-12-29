import { ServiceStatus } from "../prisma/generated/client";

export const HIDDEN_SERVICE_STATUSES: ServiceStatus[] = [ServiceStatus.DRAFT, ServiceStatus.ARCHIVED];
