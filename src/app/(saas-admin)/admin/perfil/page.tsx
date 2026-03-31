import { getProfile } from "@/actions/profile";
import { redirect } from "next/navigation";
import { UserCircle } from "lucide-react";
import ProfileForm from "@/components/profile/ProfileForm";

export default async function AdminPerfilPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <UserCircle className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mi perfil</h1>
          <p className="text-sm text-gray-500">Gestioná tu información personal y contraseña</p>
        </div>
      </div>

      <ProfileForm profile={profile} />
    </div>
  );
}
