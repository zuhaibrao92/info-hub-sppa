
'use client';

import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Mail, Phone, LifeBuoy } from 'lucide-react';
import { MainLayout } from '@/components/main-layout';

function HelpContent() {
  const router = useRouter();

  const handleContactClick = () => {
    const email = 'zuhaibrao90@gmail.com';
    const subject = encodeURIComponent('Support Request for VTO-SPPAP Hub');
    const body = encodeURIComponent(
      'Hello Support Team,\n\nI need assistance with the following issue:\n\n[Please describe your issue here]\n\nThank you!'
    );
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-start mb-4">
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
      </div>
      <Card className="max-w-2xl mx-auto">
        <CardHeader className="text-center">
          <div className="mx-auto bg-primary text-primary-foreground rounded-full h-16 w-16 flex items-center justify-center mb-4">
            <LifeBuoy className="h-8 w-8" />
          </div>
          <CardTitle>Help & Support</CardTitle>
          <CardDescription>
            Have questions or need assistance? Here’s how you can reach out.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="p-4 bg-muted/50 rounded-lg">
            <h3 className="font-semibold text-lg mb-2">Contact Information</h3>
            <div className="space-y-2 text-muted-foreground">
              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-primary" />
                <span>+92 301-7924321</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-primary" />
                <span>zuhaibrao90@gmail.com</span>
              </div>
            </div>
          </div>
          <div className="text-center">
            <p className="mb-4 text-sm text-muted-foreground">
              For direct support, click the button below to open your email client with a pre-filled template.
            </p>
            <Button onClick={handleContactClick}>
              <Mail className="mr-2 h-4 w-4" />
              Contact Support via Email
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function HelpPage() {
    return (
        <MainLayout>
            <HelpContent />
        </MainLayout>
    )
}
