import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { Calculator, Plus, Edit, Trash2, Search, IndianRupee, Clock, Route } from "lucide-react";

const rateCardSchema = z.object({
  name: z.string().min(1, "Rate card name is required"),
  vehicleType: z.string().min(1, "Vehicle type is required"),
  baseRate: z.number().min(0, "Base rate must be positive"),
  perKmRate: z.number().min(0, "Per KM rate must be positive"),
  perHourRate: z.number().min(0, "Per hour rate must be positive"),
  minimumFare: z.number().min(0, "Minimum fare must be positive"),
  waitingCharges: z.number().min(0, "Waiting charges must be positive"),
  nightCharges: z.number().min(0, "Night charges percentage must be positive"),
  peakHourMultiplier: z.number().min(1, "Peak hour multiplier must be at least 1"),
  cancellationCharges: z.number().min(0, "Cancellation charges must be positive"),
  status: z.enum(["active", "inactive"]),
});

type RateCardFormData = z.infer<typeof rateCardSchema>;

interface RateCard extends RateCardFormData {
  id: string;
  createdDate: string;
  lastModified: string;
}

export default function RateManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRateCard, setEditingRateCard] = useState<RateCard | null>(null);
  const [currentTab, setCurrentTab] = useState("rate-cards");
  const { toast } = useToast();

  // Mock data - replace with actual API
  const rateCards: RateCard[] = [
    {
      id: "1",
      name: "Standard Hatchback Rates",
      vehicleType: "Hatchback",
      baseRate: 50,
      perKmRate: 10,
      perHourRate: 150,
      minimumFare: 100,
      waitingCharges: 2,
      nightCharges: 25,
      peakHourMultiplier: 1.5,
      cancellationCharges: 50,
      status: "active",
      createdDate: "2024-01-15",
      lastModified: "2024-01-20"
    },
    {
      id: "2",
      name: "Premium Sedan Rates",
      vehicleType: "Sedan",
      baseRate: 80,
      perKmRate: 15,
      perHourRate: 200,
      minimumFare: 150,
      waitingCharges: 3,
      nightCharges: 30,
      peakHourMultiplier: 1.8,
      cancellationCharges: 75,
      status: "active",
      createdDate: "2024-01-10",
      lastModified: "2024-01-25"
    },
    {
      id: "3",
      name: "SUV Premium Rates",
      vehicleType: "SUV",
      baseRate: 120,
      perKmRate: 20,
      perHourRate: 300,
      minimumFare: 200,
      waitingCharges: 5,
      nightCharges: 35,
      peakHourMultiplier: 2.0,
      cancellationCharges: 100,
      status: "active",
      createdDate: "2024-02-01",
      lastModified: "2024-02-05"
    }
  ];

  const form = useForm<RateCardFormData>({
    resolver: zodResolver(rateCardSchema),
    defaultValues: {
      name: "",
      vehicleType: "",
      baseRate: 0,
      perKmRate: 0,
      perHourRate: 0,
      minimumFare: 0,
      waitingCharges: 0,
      nightCharges: 0,
      peakHourMultiplier: 1,
      cancellationCharges: 0,
      status: "active",
    },
  });

  const handleEdit = (rateCard: RateCard) => {
    setEditingRateCard(rateCard);
    form.reset({
      name: rateCard.name,
      vehicleType: rateCard.vehicleType,
      baseRate: rateCard.baseRate,
      perKmRate: rateCard.perKmRate,
      perHourRate: rateCard.perHourRate,
      minimumFare: rateCard.minimumFare,
      waitingCharges: rateCard.waitingCharges,
      nightCharges: rateCard.nightCharges,
      peakHourMultiplier: rateCard.peakHourMultiplier,
      cancellationCharges: rateCard.cancellationCharges,
      status: rateCard.status,
    });
    setIsDialogOpen(true);
  };

  const handleAddNew = () => {
    setEditingRateCard(null);
    form.reset();
    setIsDialogOpen(true);
  };

  const onSubmit = (data: RateCardFormData) => {
    console.log("Rate card data:", data);
    toast({
      title: "Success",
      description: `Rate card ${editingRateCard ? 'updated' : 'created'} successfully`,
    });
    setIsDialogOpen(false);
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800 border-green-200";
      case "inactive": return "bg-gray-100 text-gray-800 border-gray-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const [fareDetails, setFareDetails] = useState({
    distance: 10,
    duration: 60,
    vehicleType: "Hatchback",
    isNightTime: false,
    isPeakHour: false,
    waitingTime: 0
  });

  const calculateFare = () => {
    const rateCard = rateCards.find(r => r.vehicleType === fareDetails.vehicleType);
    if (!rateCard) return 0;

    let totalFare = rateCard.baseRate;
    totalFare += fareDetails.distance * rateCard.perKmRate;
    totalFare += (fareDetails.duration / 60) * rateCard.perHourRate;
    
    if (fareDetails.waitingTime > 0) {
      totalFare += fareDetails.waitingTime * rateCard.waitingCharges;
    }
    
    if (fareDetails.isNightTime) {
      totalFare += (totalFare * rateCard.nightCharges) / 100;
    }
    
    if (fareDetails.isPeakHour) {
      totalFare *= rateCard.peakHourMultiplier;
    }
    
    return Math.max(totalFare, rateCard.minimumFare);
  };

  return (
    <div className="space-y-6">
      <Tabs value={currentTab} onValueChange={setCurrentTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-gray-100">
          <TabsTrigger value="rate-cards" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            Rate Cards
          </TabsTrigger>
          <TabsTrigger value="calculator" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            Fare Calculator
          </TabsTrigger>
        </TabsList>

        <TabsContent value="rate-cards" className="space-y-6">
          {/* Action Bar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search rate cards..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={handleAddNew} className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Rate Card
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingRateCard ? 'Edit Rate Card' : 'Create New Rate Card'}
                  </DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Rate Card Name</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., Standard Hatchback Rates" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="vehicleType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Vehicle Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select vehicle type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="Hatchback">Hatchback</SelectItem>
                                <SelectItem value="Sedan">Sedan</SelectItem>
                                <SelectItem value="SUV">SUV</SelectItem>
                                <SelectItem value="Luxury">Luxury</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="baseRate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Base Rate (₹)</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                placeholder="50" 
                                {...field} 
                                onChange={e => field.onChange(parseFloat(e.target.value))} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="perKmRate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Per KM Rate (₹)</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                placeholder="10" 
                                {...field} 
                                onChange={e => field.onChange(parseFloat(e.target.value))} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="perHourRate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Per Hour Rate (₹)</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                placeholder="150" 
                                {...field} 
                                onChange={e => field.onChange(parseFloat(e.target.value))} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="minimumFare"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Minimum Fare (₹)</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                placeholder="100" 
                                {...field} 
                                onChange={e => field.onChange(parseFloat(e.target.value))} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="waitingCharges"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Waiting Charges (₹/min)</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                placeholder="2" 
                                {...field} 
                                onChange={e => field.onChange(parseFloat(e.target.value))} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="nightCharges"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Night Charges (%)</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                placeholder="25" 
                                {...field} 
                                onChange={e => field.onChange(parseFloat(e.target.value))} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="peakHourMultiplier"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Peak Hour Multiplier</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                step="0.1"
                                placeholder="1.5" 
                                {...field} 
                                onChange={e => field.onChange(parseFloat(e.target.value))} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="cancellationCharges"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Cancellation Charges (₹)</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                placeholder="50" 
                                {...field} 
                                onChange={e => field.onChange(parseFloat(e.target.value))} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Status</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="active">Active</SelectItem>
                              <SelectItem value="inactive">Inactive</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end space-x-2 pt-4">
                      <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                        {editingRateCard ? 'Update Rate Card' : 'Create Rate Card'}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Rate Cards Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rate Card Details</TableHead>
                    <TableHead>Base Rates</TableHead>
                    <TableHead>Additional Charges</TableHead>
                    <TableHead>Special Rates</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rateCards.map((rateCard) => (
                    <TableRow key={rateCard.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium text-gray-900">{rateCard.name}</div>
                          <div className="text-sm text-gray-500">{rateCard.vehicleType}</div>
                          <div className="text-xs text-gray-400">
                            Modified: {new Date(rateCard.lastModified).toLocaleDateString()}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="text-sm">Base: ₹{rateCard.baseRate}</div>
                          <div className="text-sm">₹{rateCard.perKmRate}/km</div>
                          <div className="text-sm">₹{rateCard.perHourRate}/hr</div>
                          <div className="text-xs text-gray-500">Min: ₹{rateCard.minimumFare}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="text-sm">Waiting: ₹{rateCard.waitingCharges}/min</div>
                          <div className="text-sm">Cancel: ₹{rateCard.cancellationCharges}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="text-sm">Night: +{rateCard.nightCharges}%</div>
                          <div className="text-sm">Peak: x{rateCard.peakHourMultiplier}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusBadgeColor(rateCard.status)}>
                          {rateCard.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => handleEdit(rateCard)}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="outline">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calculator" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Calculator Input */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5" />
                  Fare Calculator
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-1 block">Distance (KM)</label>
                    <Input 
                      type="number" 
                      value={fareDetails.distance}
                      onChange={(e) => setFareDetails({...fareDetails, distance: parseFloat(e.target.value) || 0})}
                      placeholder="10"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1 block">Duration (Minutes)</label>
                    <Input 
                      type="number" 
                      value={fareDetails.duration}
                      onChange={(e) => setFareDetails({...fareDetails, duration: parseFloat(e.target.value) || 0})}
                      placeholder="60"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1 block">Vehicle Type</label>
                  <Select 
                    value={fareDetails.vehicleType} 
                    onValueChange={(value) => setFareDetails({...fareDetails, vehicleType: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Hatchback">Hatchback</SelectItem>
                      <SelectItem value="Sedan">Sedan</SelectItem>
                      <SelectItem value="SUV">SUV</SelectItem>
                      <SelectItem value="Luxury">Luxury</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1 block">Waiting Time (Minutes)</label>
                  <Input 
                    type="number" 
                    value={fareDetails.waitingTime}
                    onChange={(e) => setFareDetails({...fareDetails, waitingTime: parseFloat(e.target.value) || 0})}
                    placeholder="0"
                  />
                </div>

                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2">
                    <input 
                      type="checkbox" 
                      checked={fareDetails.isNightTime}
                      onChange={(e) => setFareDetails({...fareDetails, isNightTime: e.target.checked})}
                      className="rounded"
                    />
                    <span className="text-sm">Night Time</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input 
                      type="checkbox" 
                      checked={fareDetails.isPeakHour}
                      onChange={(e) => setFareDetails({...fareDetails, isPeakHour: e.target.checked})}
                      className="rounded"
                    />
                    <span className="text-sm">Peak Hour</span>
                  </label>
                </div>
              </CardContent>
            </Card>

            {/* Calculator Result */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IndianRupee className="h-5 w-5" />
                  Fare Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-blue-600">
                        ₹{calculateFare().toFixed(2)}
                      </div>
                      <div className="text-sm text-gray-600">Total Fare</div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Base Rate</span>
                      <span>₹{rateCards.find(r => r.vehicleType === fareDetails.vehicleType)?.baseRate || 0}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Distance ({fareDetails.distance} km)</span>
                      <span>₹{(fareDetails.distance * (rateCards.find(r => r.vehicleType === fareDetails.vehicleType)?.perKmRate || 0)).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Duration ({fareDetails.duration} min)</span>
                      <span>₹{((fareDetails.duration / 60) * (rateCards.find(r => r.vehicleType === fareDetails.vehicleType)?.perHourRate || 0)).toFixed(2)}</span>
                    </div>
                    {fareDetails.waitingTime > 0 && (
                      <div className="flex justify-between text-sm">
                        <span>Waiting ({fareDetails.waitingTime} min)</span>
                        <span>₹{(fareDetails.waitingTime * (rateCards.find(r => r.vehicleType === fareDetails.vehicleType)?.waitingCharges || 0)).toFixed(2)}</span>
                      </div>
                    )}
                    {fareDetails.isNightTime && (
                      <div className="flex justify-between text-sm text-orange-600">
                        <span>Night Charges</span>
                        <span>+{rateCards.find(r => r.vehicleType === fareDetails.vehicleType)?.nightCharges || 0}%</span>
                      </div>
                    )}
                    {fareDetails.isPeakHour && (
                      <div className="flex justify-between text-sm text-red-600">
                        <span>Peak Hour</span>
                        <span>x{rateCards.find(r => r.vehicleType === fareDetails.vehicleType)?.peakHourMultiplier || 1}</span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}