import { useState } from "react";
import { storage } from "@/lib/firebase";
import { ref, uploadBytes } from "firebase/storage";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";

const ProductSync = () => {
  const { toast } = useToast();
  const { t } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  const handleUpload = async () => {
    if (!file) {
      toast({ title: t('products.sync.toast.select_file'), variant: "destructive" });
      return;
    }
    setIsUploading(true);
    try {
      const storageRef = ref(storage, "imports/products.csv");
      await uploadBytes(storageRef, file);
      toast({ title: t('products.sync.toast.uploaded'), description: t('products.sync.toast.upload_desc') });
    } catch (e: any) {
      toast({ title: t('products.sync.toast.error_upload'), description: e?.message || "Inténtalo de nuevo", variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRunNow = async () => {
    setIsRunning(true);
    try {
      // TODO: Implement Firebase Function for sync
      console.warn("Product sync function not yet migrated to Firebase");

      // Mock success for now to avoid breaking UI flow
      await new Promise(resolve => setTimeout(resolve, 1000));

      toast({
        title: t('products.sync.toast.simulated'),
        description: t('products.sync.toast.simulated_desc')
      });
    } catch (e: any) {
      toast({ title: t('products.sync.toast.error_run'), description: e?.message || "Revisa logs", variant: "destructive" });
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <main className="p-6 space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">{t('products.sync.title')}</h1>
        <p className="text-sm text-gray-500">{t('products.sync.subtitle')}</p>
      </header>

      <section className="space-y-3 max-w-xl">
        <a
          href="/products-template.csv"
          download
          className="inline-flex items-center text-indigo-600 hover:text-indigo-700 text-sm"
        >
          {t('products.sync.download_template')}
        </a>
        <div className="flex items-center gap-3">
          <input type="file" accept=".csv" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <Button onClick={handleUpload} disabled={isUploading}>
            {isUploading ? t('products.sync.uploading') : t('products.sync.upload_btn')}
          </Button>
        </div>
        <Button variant="secondary" onClick={handleRunNow} disabled={isRunning}>
          {isRunning ? t('products.sync.running') : t('products.sync.run_now')}
        </Button>
        <p className="text-xs text-gray-500">{t('products.sync.helper_text')}</p>
      </section>
    </main>
  );
};

export default ProductSync;
