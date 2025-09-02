
'use client';

import * as React from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useDataContext } from '@/context/data-context';
import { useAuth } from '@/context/auth-context';
import { MainLayout } from '@/components/main-layout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Briefcase, Camera, Download, Save, Star, X } from 'lucide-react';
import { LoadingSpinner } from '@/components/loading-spinner';
import { generateMonitoringReport } from '@/lib/monitoring-report';
import { useToast } from '@/hooks/use-toast';
import { addLog, addOrUpdateRecord, uploadMonitoringImage } from '@/lib/firebase/firestore';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';
import { format } from 'date-fns';

interface CapturedImage {
    file: File;
    previewUrl: string;
}

// Helper function to convert a data URI to a File object
function dataURLtoFile(dataurl: string, filename: string): File {
    const arr = dataurl.split(',');
    const mimeMatch = arr[0].match(/:(.*?);/);
    if (!mimeMatch) {
      throw new Error('Invalid data URI');
    }
    const mime = mimeMatch[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
}

async function getAddressFromCoordinates(lat: number, lng: number): Promise<{ preciseName: string, fullName: string }> {
    const accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (!accessToken) return { preciseName: "Location name not available", fullName: "(No API token)" };
    
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${accessToken}`;
    
    try {
        const response = await fetch(url);
        const data = await response.json();
        if (data.features && data.features.length > 0) {
            const bestResult = data.features[0];
            return {
                preciseName: bestResult.text || "Unnamed Location",
                fullName: bestResult.place_name || "Address not found."
            };
        }
        return { preciseName: "Location name not found.", fullName: "" };
    } catch (error) {
        console.error("Error fetching address:", error);
        return { preciseName: "Error fetching location name.", fullName: "" };
    }
}


function MonitoringContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { allRecords, initialDataLoaded, refreshRecords } = useDataContext();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const recordId = searchParams.get('id');
  
  const [capturedImages, setCapturedImages] = React.useState<CapturedImage[]>([]);
  const [location, setLocation] = React.useState<{ lat: number; lng: number } | null>(null);
  
  const [comments, setComments] = React.useState('');
  const [rating, setRating] = React.useState([5]);
  const [visitorName, setVisitorName] = React.useState('');
  
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const record = React.useMemo(() => {
    return allRecords.find(r => r.id === recordId);
  }, [allRecords, recordId]);
  
  React.useEffect(() => {
    if (record) {
      setComments(record.monitoring_comments || '');
      // If there are URLs from a previous visit, we can show placeholders.
      if (record.monitoring_image_urls?.length) {
         setCapturedImages(record.monitoring_image_urls.map((url, i) => ({
             file: new File([], `stored_image_${i}.jpg`), // Placeholder file
             previewUrl: url,
         })));
      }
      setRating([record.monitoring_rating || 5]);
      setVisitorName(record.monitoring_visitor_name || user?.name || '');
      setLocation(record.monitoring_location || null);
    } else if (user) {
        setVisitorName(user.name);
    }
  }, [record, user]);

  const handleCameraClick = () => {
    if (capturedImages.length >= 4) {
      toast({ variant: "destructive", title: "Limit Exceeded", description: "You can only capture up to 4 images." });
      return;
    }
    // Trigger the hidden file input
    fileInputRef.current?.click();
  };
  
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      
      toast({ title: "Capturing location..." });
      
      navigator.geolocation.getCurrentPosition(
        async (position) => {
            const { latitude, longitude } = position.coords;
            setLocation({ lat: latitude, lng: longitude });
            toast({ title: "Location Captured", description: `Lat: ${latitude.toFixed(5)}, Lng: ${longitude.toFixed(5)}` });
            
            const addressInfo = await getAddressFromCoordinates(latitude, longitude);
            toast({ title: "Location Name Found", description: addressInfo.fullName });

            processImage(file, { lat: latitude, lng: longitude }, addressInfo.preciseName, addressInfo.fullName);
        },
        (error) => {
            console.error("Geolocation error:", error);
            toast({ variant: "destructive", title: "Location Error", description: "Could not get your location. Please enable location services." });
            // Process image even without location
            processImage(file, null, "Address not available", "");
        },
        { enableHighAccuracy: true }
      );

      // Reset file input value to allow capturing the same file again
      event.target.value = '';
    }
  };

  const processImage = (file: File, loc: {lat: number, lng: number} | null, preciseName: string, fullName: string) => {
    const reader = new FileReader();
    reader.onload = (e) => {
        const img = document.createElement('img');
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            // --- Image Resizing Logic ---
            const MAX_WIDTH = 1280;
            let width = img.width;
            let height = img.height;

            if (width > MAX_WIDTH) {
                height = (MAX_WIDTH / width) * height;
                width = MAX_WIDTH;
            }
            canvas.width = width;
            canvas.height = height;
            
            // Draw resized image
            ctx.drawImage(img, 0, 0, width, height);

            // --- Watermarking Logic ---
            const timestamp = format(new Date(), 'yyyy-MM-dd HH:mm:ss');
            const locationText = loc ? `Lat: ${loc.lat.toFixed(5)}, Lng: ${loc.lng.toFixed(5)}` : 'Location not available';
            
            const textLines = [preciseName, fullName, locationText, timestamp];
            const lineHeight = Math.max(20, height / 35); // Dynamic line height based on image height
            const padding = lineHeight / 2;
            const backgroundHeight = (textLines.length * lineHeight) + (padding * 2);

            // Draw semi-transparent background for text
            ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
            ctx.fillRect(0, height - backgroundHeight, width, backgroundHeight);

            let currentY = height - backgroundHeight + padding + (lineHeight * 0.8);

            // Draw precise name in highlighted color
            ctx.font = `bold ${lineHeight * 0.8}px Arial`;
            ctx.fillStyle = '#FFD700'; // Gold color
            ctx.fillText(preciseName, padding, currentY);
            currentY += lineHeight;

            // Draw full name
            ctx.font = `${lineHeight * 0.7}px Arial`;
            ctx.fillStyle = 'white';
            ctx.fillText(fullName, padding, currentY);
            currentY += lineHeight;
            
            // Draw timestamp and coordinates
            ctx.font = `${lineHeight * 0.7}px Arial`;
            ctx.fillText(`${locationText}`, padding, currentY);
            currentY += lineHeight;
            ctx.fillText(`${timestamp}`, padding, currentY);

            // Get new image data as high-quality JPEG
            const watermarkedDataUrl = canvas.toDataURL('image/jpeg', 0.9); // 0.9 quality
            const watermarkedFile = dataURLtoFile(watermarkedDataUrl, file.name.replace(/\.[^/.]+$/, ".jpg"));

            setCapturedImages(prev => [...prev, { file: watermarkedFile, previewUrl: watermarkedDataUrl }]);
        };
        img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };


  const removeImage = (index: number) => {
    setCapturedImages(prev => prev.filter((_, i) => i !== index));
  };
  
  const handleSave = async () => {
    if (!record || !user) {
       toast({ variant: "destructive", title: "Error", description: "Record or user not found." });
       return;
    }

    setIsSaving(true);
    try {
        // Filter for new images that need to be uploaded
        const imagesToUpload = capturedImages.filter(img => img.previewUrl.startsWith('data:image/'));
        const uploadPromises = imagesToUpload.map(img => uploadMonitoringImage(img.file, record.id!));
        
        // Get URLs of already uploaded images (placeholders in this logic)
        const existingUrls = capturedImages
            .filter(img => !img.previewUrl.startsWith('data:image/'))
            .map(img => img.previewUrl);

        const uploadedUrls = await Promise.all(uploadPromises);
        const allImageUrls = [...existingUrls, ...uploadedUrls];

        const dataToSave = {
            monitoring_comments: comments,
            monitoring_image_urls: allImageUrls,
            monitoring_visit_date: new Date(),
            monitoring_rating: rating[0],
            monitoring_visitor_name: visitorName,
            monitoring_location: location
        };

        await addOrUpdateRecord(record.id!, dataToSave);
        await addLog(user.name, `updated monitoring details for '${record.centre_code}'.`);
        await refreshRecords();
        
        toast({ title: "Visit Details Saved", description: "Monitoring information has been successfully updated." });
    } catch (error) {
        console.error("Failed to save monitoring details:", error);
        toast({ variant: "destructive", title: "Save Failed", description: "Could not save monitoring details." });
    } finally {
        setIsSaving(false);
    }
  };

  const handleDownload = async () => {
    if (!record || !user) {
        toast({ variant: "destructive", title: "Error", description: "Record details not found." });
        return;
    }
    if (capturedImages.length === 0) {
        toast({ variant: "destructive", title: "No Images", description: "Please capture at least one image to generate the report." });
        return;
    }

    setIsGenerating(true);
    try {
        // Pass the array of File objects or URL strings to the report generator
        const imageSources = capturedImages.map(img => 
            img.previewUrl.startsWith('data:') ? img.file : img.previewUrl
        );
        await generateMonitoringReport(record, comments, imageSources);
        await addLog(user.name, `downloaded monitoring report for '${record.centre_code}'.`);
        toast({ title: "Report Generated", description: "The monitoring report has been downloaded." });
    } catch (error: any) {
        console.error("Failed to generate report:", error);
        toast({ variant: "destructive", title: "Generation Failed", description: error.message || "Could not generate the report." });
    } finally {
        setIsGenerating(false);
    }
  };

  if (!initialDataLoaded || !user) {
    return <div className="flex items-center justify-center h-full"><LoadingSpinner /></div>;
  }

  if (!record) {
    return (
      <div className="container mx-auto py-10 text-center">
        <p className="text-destructive">Record not found.</p>
        <Button variant="link" onClick={() => router.push('/data-table?status=Ongoing')}>Go back</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-start mb-4">
        <Button variant="outline" onClick={() => router.push('/data-table?status=Ongoing')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Field Visits
        </Button>
      </div>

      <Card className="max-w-4xl mx-auto">
        <CardHeader className="text-center">
          <div className="mx-auto bg-primary text-primary-foreground rounded-full h-12 w-12 flex items-center justify-center mb-4">
            <Briefcase className="h-6 w-6" />
          </div>
          <CardTitle>Monitoring Visit Details</CardTitle>
          <CardDescription>Log and save details for your visit to an ongoing training center.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          <div className="space-y-4">
             <h3 className="font-semibold text-lg border-b pb-2">Batch Information</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><Label>Centre Code</Label><Input value={record.centre_code} disabled /></div>
                 <div><Label>District</Label><Input value={record.district} disabled /></div>
                 <div><Label>Trade Name</Label><Input value={record.trade_name} disabled /></div>
                 <div><Label>Venue</Label><Input value={record.centre_venue_location} disabled /></div>
             </div>
          </div>

           <div className="space-y-4">
             <h3 className="font-semibold text-lg border-b pb-2">Visit Details</h3>
             <div>
                <Label htmlFor="visitor-name">Visitor Name</Label>
                <Input id="visitor-name" value={visitorName} onChange={(e) => setVisitorName(e.target.value)} placeholder="Enter name of visitor(s)" />
             </div>
              <div>
                <Label htmlFor="visitor-comments">Visitor Comments</Label>
                <Textarea id="visitor-comments" placeholder="Enter your observations, findings, and any remarks..." className="min-h-[150px]" value={comments} onChange={(e) => setComments(e.target.value)} />
              </div>
              <div>
                 <Label>Center Photographs (Max 4)</Label>
                 <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                  />
                 <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                    {capturedImages.map((img, index) => (
                      <div key={index} className="relative group aspect-square">
                        {img.previewUrl.startsWith('data:') ? (
                            <Image
                               src={img.previewUrl}
                               alt={`Captured image ${index + 1}`}
                               layout="fill"
                               objectFit="cover"
                               className="rounded-md border-2 border-dashed"
                            />
                        ) : (
                            <div className="flex items-center justify-center w-full h-full bg-muted rounded-md border-2 border-dashed">
                                <p className="text-sm text-muted-foreground">{img.previewUrl}</p>
                            </div>
                        )}
                        <button onClick={() => removeImage(index)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                 </div>
                 <div className="mt-4 flex gap-2">
                    <Button variant="outline" onClick={handleCameraClick} disabled={capturedImages.length >= 4}>
                      <Camera className="mr-2 h-4 w-4" /> Capture Image & Location
                    </Button>
                 </div>
                 {location && <p className="text-xs text-muted-foreground mt-2">Last captured location: Lat: {location.lat.toFixed(5)}, Lng: {location.lng.toFixed(5)}</p>}
              </div>
               <div className="space-y-2 pt-4">
                 <Label htmlFor="performance-rating">Performance Rating</Label>
                 <div className="flex items-center gap-4">
                    <Star className="h-5 w-5 text-primary" />
                    <Slider id="performance-rating" min={1} max={10} step={1} value={rating} onValueChange={setRating} />
                    <Badge variant="outline" className="w-28 justify-center text-sm">{rating[0]} / 10</Badge>
                 </div>
              </div>
          </div>

          <div className="flex justify-end pt-4 space-x-4">
             <Button onClick={handleSave} disabled={isSaving || isGenerating}>
                {isSaving ? <LoadingSpinner className="mr-2 h-4 w-4" /> : <Save className="mr-2 h-4 w-4" />}
                {isSaving ? 'Saving...' : 'Save Visit Details'}
             </Button>
             <Button onClick={handleDownload} disabled={isGenerating || isSaving || capturedImages.length === 0}>
                {isGenerating ? <LoadingSpinner className="mr-2 h-4 w-4" /> : <Download className="mr-2 h-4 w-4" />}
                {isGenerating ? 'Generating...' : 'Download Visit Report'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function MonitoringPage() {
  return (
    <MainLayout>
      <MonitoringContent />
    </MainLayout>
  );
}

    