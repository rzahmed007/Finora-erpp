export type HomeUserStatus = 'active' | 'inactive';

export interface HomeUser {
  id: string;
  ownerId: string;
  memberUserId: string;
  fullName: string;
  mobileNumber: string;
  status: HomeUserStatus;
  invitedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateHomeUserInput {
  fullName: string;
  mobileNumber: string;
  password: string;
}
