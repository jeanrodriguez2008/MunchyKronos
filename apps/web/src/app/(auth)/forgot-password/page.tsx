import Image from 'next/image';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Footer } from '@/components/footer';
import { ForgotPasswordForm } from './_components/forgot-password-form';

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen flex-col bg-muted/40">
      <div className="flex flex-1 items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardHeader className="items-center gap-4 text-center">
            <div className="relative h-10 w-full max-w-[16rem]">
              <Image
                src="/logo.jpeg"
                alt="MunchyKronos"
                fill
                priority
                sizes="256px"
                className="object-contain"
              />
            </div>
            <div className="space-y-1">
              <CardTitle className="text-xl">Recuperar contraseña</CardTitle>
              <CardDescription>Te enviaremos un enlace para restablecerla.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ForgotPasswordForm />
          </CardContent>
        </Card>
      </div>
      <Footer />
    </main>
  );
}
