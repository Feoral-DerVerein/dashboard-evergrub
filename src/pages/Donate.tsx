import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { BottomNav } from "@/components/Dashboard";
import { ArrowLeft, Heart, FileText, CalendarIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DonationForm } from "@/components/DonationForm";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/context/AuthContext";
import { useEffect } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

// Date Picker Imports
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format, subDays, isWithinInterval } from "date-fns";
import { cn } from "@/lib/utils";
import { DateRange } from "react-day-picker";

type CharityProps = {
  name: string;
  description: string;
};

// ... (rest of charitiesByState and australianStates configs)

const CharityCard = ({
  charity
}: {
  charity: CharityProps;
}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);

  const handleOpenForm = () => {
    setIsFormOpen(true);
  };

  return (
    <>
      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-red-500" />
            {charity.name}
          </CardTitle>
          <CardDescription>{charity.description}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button onClick={handleOpenForm} size="sm" className="w-auto">
            Donate
          </Button>
        </CardFooter>
      </Card>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Donate to {charity.name}</DialogTitle>
          </DialogHeader>
          <DonationForm onClose={() => setIsFormOpen(false)} ngoName={charity.name} />
        </DialogContent>
      </Dialog>
    </>
  );
};

const Donate = () => {
  const [selectedState, setSelectedState] = useState("All States");
  const charities = charitiesByState[selectedState as keyof typeof charitiesByState];
  const { user } = useAuth();
  const [donations, setDonations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Date Range State
  const [date, setDate] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });

  useEffect(() => {
    if (user) {
      fetchDonations();
    }
  }, [user]);

  const fetchDonations = async () => {
    try {
      // Fetch both history and pending to show all
      const { donationService } = await import('@/services/donationService');
      const [history, pending] = await Promise.all([
        donationService.getHistory(user?.uid || 'demo-user'),
        donationService.getPendingProposals(user?.uid || 'demo-user')
      ]);
      const allDonations = [...pending, ...history].sort((a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      setDonations(allDonations);
    } catch (error) {
      console.error("Error fetching donations:", error);
    } finally {
      setLoading(false);
    }
  };

  // Filter donations based on date range
  const filteredDonations = donations.filter(donation => {
    if (!date?.from || !date?.to) return true;
    const donationDate = new Date(donation.created_at);
    return isWithinInterval(donationDate, { start: date.from, end: date.to });
  });

  return <div className="min-h-screen bg-gray-50 pb-20 md:pb-0 md:flex md:items-center md:justify-center">
    <div className="max-w-md md:max-w-7xl mx-auto bg-white min-h-screen md:min-h-0 md:rounded-xl md:shadow-sm md:my-0 w-full">
      <header className="px-6 pt-8 pb-6 sticky top-0 bg-white z-10 border-b">
        <div className="flex items-center mb-1">
          <Link to="/dashboard" className="mr-2">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-xl font-semibold">Donate</h1>
        </div>
      </header>

      <main className="px-6 py-4 space-y-8">
        <section>
          <div className="mb-6">
            <h2 className="text-lg font-medium mb-2">Support Food Charity</h2>
            <p className="text-gray-600 text-sm mb-4">
              Help those in need by donating to food banks making a difference.
            </p>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Select your state:</label>
              <Select value={selectedState} onValueChange={setSelectedState}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose your state" />
                </SelectTrigger>
                <SelectContent>
                  {australianStates.map((state) => (
                    <SelectItem key={state} value={state}>
                      {state}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {charities.map((charity) => (
              <CharityCard key={charity.name} charity={charity} />
            ))}
          </div>
        </section>

        <section>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-4">
            <h2 className="text-lg font-medium">Your Donations</h2>

            {/* Date Picker */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  id="date"
                  variant={"outline"}
                  className={cn(
                    "w-[260px] justify-start text-left font-normal",
                    !date && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date?.from ? (
                    date.to ? (
                      <>
                        {format(date.from, "LLL dd, y")} -{" "}
                        {format(date.to, "LLL dd, y")}
                      </>
                    ) : (
                      format(date.from, "LLL dd, y")
                    )
                  ) : (
                    <span>Pick a date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={date?.from}
                  selected={date}
                  onSelect={setDate}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>NGO</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Certificate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-4">Loading...</TableCell>
                    </TableRow>
                  ) : filteredDonations.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-4 text-gray-500">
                        {donations.length > 0 ? "No donations found for this period." : "No donations yet."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredDonations.map((donation) => (
                      <TableRow key={donation.id}>
                        <TableCell className="font-medium">{donation.ngo}</TableCell>
                        <TableCell>{donation.quantity}</TableCell>
                        <TableCell>
                          <Badge variant={donation.status === 'delivered' ? 'default' : 'secondary'}>
                            {donation.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{new Date(donation.created_at).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Download Tax Certificate"
                            onClick={async () => {
                              const { donationCertificateService } = await import('@/services/donationCertificateService');
                              // Mock Donor Data (In production, get from user profile)
                              const mockDonor = {
                                name: user?.displayName || "Mi Supermercado S.L.",
                                nif: "B12345678",
                                address: "Calle Comercio 123, Madrid"
                              };
                              donationCertificateService.generateCertificate(donation, mockDonor);
                              toast.success("Certificate downloaded!");
                            }}
                          >
                            <FileText className="h-4 w-4 text-gray-500 hover:text-blue-600" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </section>
      </main>

      <BottomNav />
    </div>
  </div>;
};

export default Donate;