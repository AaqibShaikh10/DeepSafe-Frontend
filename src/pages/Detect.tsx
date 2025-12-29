import { useState, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Upload,
  FileVideo,
  FileAudio,
  CheckCircle,
  AlertTriangle,
  Download,
  Share,
  Loader2,
  Play,
  X
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/Navigation";
import detectionBackground from "@/assets/detection-background.png";

// TypeScript interface for the expected API response
interface DetectionApiResponse {
  isReal: boolean;
  confidence: number;
  analysis: {
    visualAnalysis: number;
    audioAnalysis: number;
    metadata: number;
  };
}

// Error response interface
interface ApiError {
  message: string;
  code?: string;
}

const Detect = () => {
  const [dragActive, setDragActive] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<DetectionApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Create preview URL for uploaded file
  const filePreviewUrl = useMemo(() => {
    if (uploadedFile) {
      return URL.createObjectURL(uploadedFile);
    }
    return null;
  }, [uploadedFile]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFile(files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    // Validate file type
    if (!file.type.startsWith('video/') && !file.type.startsWith('audio/')) {
      toast({
        title: "Invalid File",
        description: "Please upload a video or audio file",
        variant: "destructive",
      });
      return;
    }

    setUploadedFile(file);
    setError(null);
    setResult(null);
    // Don't auto-start analysis - wait for user to click button
  };

  /**
   * Sends the file to the backend API for deepfake detection analysis.
   */
  const startAnalysis = async () => {
    if (!uploadedFile) return;

    setIsProcessing(true);
    setResult(null);
    setError(null);

    const formData = new FormData();
    formData.append("file", uploadedFile);
    formData.append("filename", uploadedFile.name);
    formData.append("type", uploadedFile.type);

    try {
      const API_ENDPOINT = "/api/detect";

      const response = await fetch(API_ENDPOINT, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData: ApiError = await response.json().catch(() => ({
          message: `Server error: ${response.status}`
        }));
        throw new Error(errorData.message || "Failed to analyze file");
      }

      const data: DetectionApiResponse = await response.json();

      setResult(data);
      toast({
        title: "Analysis Complete",
        description: `File analyzed with ${data.confidence}% confidence`,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unexpected error occurred";
      setError(errorMessage);
      toast({
        title: "Analysis Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('video/')) return FileVideo;
    if (file.type.startsWith('audio/')) return FileAudio;
    return Upload;
  };

  const isVideo = uploadedFile?.type.startsWith('video/');
  const isAudio = uploadedFile?.type.startsWith('audio/');

  const resetDetection = () => {
    if (filePreviewUrl) {
      URL.revokeObjectURL(filePreviewUrl);
    }
    setUploadedFile(null);
    setIsProcessing(false);
    setResult(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Shared Navigation */}
      <Navigation />

      {/* Background Image */}
      <div
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: `url(${detectionBackground})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-background/95 via-background/85 to-background/90"></div>
      </div>

      {/* Floating orbs */}
      <div className="absolute top-1/3 right-1/4 w-72 h-72 bg-accent/5 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute bottom-1/3 left-1/4 w-64 h-64 bg-primary/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1.5s' }}></div>

      {/* Main Content - with padding-top for fixed navbar */}
      <div className="relative z-10 container mx-auto px-6 lg:px-8 pt-28 pb-16">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-14">
            <h1 className="text-4xl lg:text-5xl font-bold mb-6 gradient-text tracking-tight">
              Deepfake Detection
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Upload your video or audio file to analyze for deepfake content using our advanced AI technology
            </p>
          </div>

          {/* Upload Zone - No file selected */}
          {!uploadedFile && (
            <Card className="glass-card border border-accent/20 shadow-2xl">
              <CardContent className="p-12">
                <div
                  className={`border-2 border-dashed rounded-2xl p-20 text-center transition-all duration-300 cursor-pointer ${dragActive
                      ? 'border-accent bg-accent/10 scale-[1.02]'
                      : 'border-accent/30 hover:border-accent/60 hover:bg-accent/5'
                    }`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="w-20 h-20 mx-auto mb-8 rounded-full bg-accent/10 flex items-center justify-center">
                    <Upload className="h-10 w-10 text-accent" />
                  </div>
                  <h3 className="text-2xl font-semibold mb-4 text-foreground">Upload Video or Audio</h3>
                  <p className="text-muted-foreground mb-6 text-base max-w-md mx-auto">
                    Drag and drop your file here, or click to browse your computer
                  </p>
                  <p className="text-sm text-muted-foreground/60 mb-10">
                    Supported: MP4, AVI, MOV, MKV, WebM, MP3, WAV, FLAC, AAC (Max 100MB)
                  </p>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/*,audio/*"
                    onChange={handleFileInput}
                    className="hidden"
                  />

                  <Button
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="cyber-button text-accent-foreground font-semibold px-12 py-4 text-base shadow-lg shadow-accent/20"
                  >
                    Select File
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* File Uploaded - Ready to Analyze */}
          {uploadedFile && !isProcessing && !result && !error && (
            <div className="space-y-8">
              {/* Media Preview Card */}
              <Card className="glass-card border border-accent/20 overflow-hidden">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-4 text-lg">
                      {(() => {
                        const IconComponent = getFileIcon(uploadedFile);
                        return <IconComponent className="h-6 w-6 text-accent" />;
                      })()}
                      <span className="truncate">{uploadedFile.name}</span>
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={resetDetection}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-5 w-5" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-2">
                  <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                    <span>Size: {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB</span>
                    <span>Type: {uploadedFile.type || 'Unknown'}</span>
                  </div>

                  {/* Media Preview */}
                  {filePreviewUrl && (
                    <div className="rounded-lg overflow-hidden bg-black/30">
                      {isVideo && (
                        <video
                          src={filePreviewUrl}
                          controls
                          className="w-full max-h-80 object-contain"
                          preload="metadata"
                        />
                      )}
                      {isAudio && (
                        <div className="p-6 flex flex-col items-center">
                          <div className="w-24 h-24 rounded-full bg-accent/10 flex items-center justify-center mb-4">
                            <FileAudio className="h-12 w-12 text-accent" />
                          </div>
                          <audio
                            src={filePreviewUrl}
                            controls
                            className="w-full max-w-md"
                            preload="metadata"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button
                  onClick={startAnalysis}
                  className="cyber-button text-accent-foreground font-semibold px-12 py-4 text-base shadow-lg shadow-accent/20"
                >
                  <Play className="h-5 w-5 mr-2" />
                  Start Detection
                </Button>
                <Button
                  variant="outline"
                  onClick={resetDetection}
                  className="border-accent/50 text-accent hover:bg-accent/10 px-8 py-4"
                >
                  Choose Different File
                </Button>
              </div>
            </div>
          )}

          {/* Processing State */}
          {uploadedFile && isProcessing && (
            <div className="space-y-8">
              {/* Media Preview Card */}
              <Card className="glass-card border border-accent/20 overflow-hidden">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-4 text-lg">
                    {(() => {
                      const IconComponent = getFileIcon(uploadedFile);
                      return <IconComponent className="h-6 w-6 text-accent" />;
                    })()}
                    <span className="truncate">{uploadedFile.name}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-2">
                  <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                    <span>Size: {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB</span>
                    <span>Type: {uploadedFile.type || 'Unknown'}</span>
                  </div>

                  {/* Media Preview */}
                  {filePreviewUrl && (
                    <div className="rounded-lg overflow-hidden bg-black/30">
                      {isVideo && (
                        <video
                          src={filePreviewUrl}
                          controls
                          className="w-full max-h-80 object-contain"
                          preload="metadata"
                        />
                      )}
                      {isAudio && (
                        <div className="p-6 flex flex-col items-center">
                          <div className="w-24 h-24 rounded-full bg-accent/10 flex items-center justify-center mb-4">
                            <FileAudio className="h-12 w-12 text-accent" />
                          </div>
                          <audio
                            src={filePreviewUrl}
                            controls
                            className="w-full max-w-md"
                            preload="metadata"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Processing Indicator */}
              <Card className="glass-card border border-accent/20">
                <CardContent className="p-14">
                  <div className="text-center space-y-8">
                    <div className="space-y-4">
                      <div className="w-16 h-16 mx-auto rounded-full bg-accent/10 flex items-center justify-center">
                        <Loader2 className="h-8 w-8 text-accent animate-spin" />
                      </div>
                      <h3 className="text-xl font-semibold">Analyzing Content...</h3>
                      <p className="text-muted-foreground">
                        Our AI is examining your file for signs of manipulation
                      </p>
                    </div>

                    <div className="w-full max-w-md mx-auto">
                      <Progress value={undefined} className="h-2 animate-pulse" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm pt-4">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-2 h-2 bg-accent rounded-full animate-pulse"></div>
                        <span className="text-muted-foreground">Visual Analysis</span>
                      </div>
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-2 h-2 bg-accent rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                        <span className="text-muted-foreground">Audio Analysis</span>
                      </div>
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-2 h-2 bg-accent rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                        <span className="text-muted-foreground">Metadata Check</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Error State */}
          {uploadedFile && error && !isProcessing && (
            <div className="space-y-8">
              <Card className="border border-destructive/30 bg-destructive/5 backdrop-blur-sm">
                <CardContent className="p-12">
                  <div className="text-center space-y-6">
                    <div className="w-16 h-16 mx-auto rounded-full bg-destructive/10 flex items-center justify-center">
                      <AlertTriangle className="h-8 w-8 text-destructive" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-semibold mb-3 text-destructive">
                        Analysis Failed
                      </h3>
                      <p className="text-muted-foreground max-w-md mx-auto">
                        {error}
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                      <Button
                        onClick={startAnalysis}
                        className="cyber-button text-accent-foreground font-semibold px-10"
                      >
                        Try Again
                      </Button>
                      <Button
                        variant="outline"
                        onClick={resetDetection}
                        className="border-accent/50 text-accent hover:bg-accent/10 px-10"
                      >
                        Choose Different File
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Results */}
          {uploadedFile && result && (
            <div className="space-y-8">
              {/* Media Preview Card */}
              <Card className="glass-card border border-accent/20 overflow-hidden">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-4 text-lg">
                    {(() => {
                      const IconComponent = getFileIcon(uploadedFile);
                      return <IconComponent className="h-6 w-6 text-accent" />;
                    })()}
                    <span className="truncate">{uploadedFile.name}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-2">
                  <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                    <span>Size: {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB</span>
                    <span>Type: {uploadedFile.type || 'Unknown'}</span>
                  </div>

                  {/* Media Preview */}
                  {filePreviewUrl && (
                    <div className="rounded-lg overflow-hidden bg-black/30">
                      {isVideo && (
                        <video
                          src={filePreviewUrl}
                          controls
                          className="w-full max-h-80 object-contain"
                          preload="metadata"
                        />
                      )}
                      {isAudio && (
                        <div className="p-6 flex flex-col items-center">
                          <div className="w-24 h-24 rounded-full bg-accent/10 flex items-center justify-center mb-4">
                            <FileAudio className="h-12 w-12 text-accent" />
                          </div>
                          <audio
                            src={filePreviewUrl}
                            controls
                            className="w-full max-w-md"
                            preload="metadata"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Result Card */}
              <Card className="glass-card border border-accent/20">
                <CardContent className="p-12">
                  <div className="text-center space-y-8">
                    <div className="flex items-center justify-center">
                      {result.isReal ? (
                        <div className="w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center">
                          <CheckCircle className="h-12 w-12 text-green-400" />
                        </div>
                      ) : (
                        <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center">
                          <AlertTriangle className="h-12 w-12 text-red-400" />
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="text-3xl font-bold mb-3">
                        <span className={result.isReal ? 'text-green-400' : 'text-red-400'}>
                          {result.isReal ? 'Authentic Content' : 'Deepfake Detected'}
                        </span>
                      </h3>
                      <p className="text-lg text-muted-foreground">
                        Confidence: <span className="font-semibold text-foreground">{result.confidence}%</span>
                      </p>
                    </div>

                    <Badge
                      variant={result.isReal ? 'default' : 'destructive'}
                      className="text-base px-6 py-2 font-medium"
                    >
                      {result.isReal ? 'Real Content' : 'Synthetic Content'}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Detailed Analysis */}
              <Card className="glass-card border border-accent/20">
                <CardHeader>
                  <CardTitle className="text-lg">Detailed Analysis</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {result.analysis.visualAnalysis > 0 && (
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Visual Analysis</span>
                          <span className="font-medium">{result.analysis.visualAnalysis}%</span>
                        </div>
                        <Progress value={result.analysis.visualAnalysis} className="h-2" />
                      </div>
                    )}

                    {result.analysis.audioAnalysis > 0 && (
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Audio Analysis</span>
                          <span className="font-medium">{result.analysis.audioAnalysis}%</span>
                        </div>
                        <Progress value={result.analysis.audioAnalysis} className="h-2" />
                      </div>
                    )}

                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Metadata Check</span>
                        <span className="font-medium">{result.analysis.metadata}%</span>
                      </div>
                      <Progress value={result.analysis.metadata} className="h-2" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                <Button
                  onClick={resetDetection}
                  className="cyber-button text-accent-foreground font-semibold px-10"
                >
                  Analyze New File
                </Button>
                <Button
                  variant="outline"
                  className="border-accent/50 text-accent hover:bg-accent hover:text-accent-foreground px-10 transition-all duration-200"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download Report
                </Button>
                <Button
                  variant="outline"
                  className="border-accent/50 text-accent hover:bg-accent hover:text-accent-foreground px-10 transition-all duration-200"
                >
                  <Share className="h-4 w-4 mr-2" />
                  Share Results
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Detect;