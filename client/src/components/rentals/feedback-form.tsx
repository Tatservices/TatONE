import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { customerFeedbackSchema, type CustomerFeedbackData } from "@shared/schema";
import { Star } from "lucide-react";

interface FeedbackFormProps {
  bookingId: string;
  onSuccess?: () => void;
}

export default function FeedbackForm({ bookingId, onSuccess }: FeedbackFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<CustomerFeedbackData>({
    resolver: zodResolver(customerFeedbackSchema),
    defaultValues: {
      customerRating: 5,
      customerFeedback: "",
      customerComplaints: "",
    },
  });

  const feedbackMutation = useMutation({
    mutationFn: async (data: CustomerFeedbackData) => {
      const response = await apiRequest("POST", `/api/car-rentals/${bookingId}/feedback`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Customer feedback recorded successfully. Ready for billing.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit feedback",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CustomerFeedbackData) => {
    feedbackMutation.mutate(data);
  };

  const rating = form.watch("customerRating");

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="bg-indigo-50 dark:bg-indigo-950 p-4 rounded-lg border border-indigo-200 dark:border-indigo-800">
          <h4 className="font-semibold text-indigo-900 dark:text-indigo-100 mb-2">
            ⭐ Customer Feedback
          </h4>
          <p className="text-sm text-indigo-700 dark:text-indigo-300">
            Collect customer feedback about the trip experience and service quality.
          </p>
        </div>

        <FormField
          control={form.control}
          name="customerRating"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Overall Rating</FormLabel>
              <FormControl>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => field.onChange(star)}
                      className={`p-1 transition-colors ${
                        star <= rating
                          ? "text-yellow-400"
                          : "text-gray-300 dark:text-gray-600"
                      }`}
                    >
                      <Star className="w-8 h-8 fill-current" />
                    </button>
                  ))}
                  <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">
                    {rating} star{rating !== 1 ? "s" : ""}
                  </span>
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="customerFeedback"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Customer Feedback</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="What did the customer say about the trip experience, driver behavior, vehicle condition, punctuality, etc.?"
                  rows={4}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="customerComplaints"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Complaints / Issues (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="Any complaints or issues raised by the customer..."
                  rows={3}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex gap-2 pt-4">
          <Button
            type="submit"
            disabled={feedbackMutation.isPending}
            className="flex-1"
          >
            {feedbackMutation.isPending ? "Submitting..." : "Submit Feedback"}
          </Button>
        </div>
      </form>
    </Form>
  );
}