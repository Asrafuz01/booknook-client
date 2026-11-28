"use client";

import { Suspense } from "react";
import ProtectedRoute from "@/components/protected-route";
import { authClient } from "@/lib/auth-client";
import { getInitials } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BadgeCheck, CalendarDays } from "lucide-react";

type ProfileUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  emailVerified?: boolean;
  createdAt?: string | Date;
};

function ProfileContent() {
  const { data } = authClient.useSession();
  const user = data?.user as ProfileUser | undefined;

  if (!user) return null;

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "—";

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-12">
      <div className="flex flex-col items-center gap-4 text-center">
        <Avatar size="lg" className="size-20">
          <AvatarImage src={user.image ?? undefined} alt={user.name} />
          <AvatarFallback className="text-xl">{getInitials(user.name)}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{user.name}</h1>
          <p className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
            {user.email}
            {user.emailVerified ? (
              <BadgeCheck className="h-4 w-4 text-green-600" aria-label="Email verified" />
            ) : null}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account Info</CardTitle>
          <CardDescription>Your BookNook account details</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="flex flex-col divide-y text-sm">
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-muted-foreground">User ID</dt>
              <dd className="truncate font-mono" title={user.id}>
                {user.id}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-muted-foreground">Email verified</dt>
              <dd>{user.emailVerified ? "Yes" : "No"}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="flex items-center gap-1.5 text-muted-foreground">
                <CalendarDays className="h-4 w-4" />
                Member since
              </dt>
              <dd>{memberSince}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-muted-foreground">Photo</dt>
              <dd className="max-w-[14rem] truncate" title={user.image ?? undefined}>
                {user.image || "Not set"}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-hidden="true" />}>
      <ProtectedRoute>
        <ProfileContent />
      </ProtectedRoute>
    </Suspense>
  );
}
