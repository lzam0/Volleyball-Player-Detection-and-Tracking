"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { useAuth } from '@/context/AuthContext'


// Validation Schemas
const signInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
})

const signUpSchema = z.object({
  email: z.string().email("Invalid email address"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
})

type FormType = 'sign-in' | 'sign-up'

// AuthForm Component
const AuthForm = ({ type }: { type: FormType }) => {
  // State for error, success, and loading
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  // Hydration-safe flag to prevent SSR mismatch
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const router = useRouter()
  const { login } = useAuth() // Get login function from context

  // Use schema depending on form type
  const formSchema = type === 'sign-in' ? signInSchema : signUpSchema

  // React Hook Form setup
  type SignInValues = z.infer<typeof signInSchema>
  type SignUpValues = z.infer<typeof signUpSchema>

  const form = useForm<SignInValues | SignUpValues>({
    resolver: zodResolver(formSchema),
    defaultValues: type === 'sign-in'
      ? { email: "", password: "" }
      : { email: "", firstName: "", lastName: "", password: "", confirmPassword: "" },
  })


  // Handle form submission with type guard
  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setError("")
    setSuccess("")
    setIsLoading(true)

    try {
      const endpoint = type === 'sign-in'
        ? `${process.env.NEXT_PUBLIC_API_URL}/api/login`
        : `${process.env.NEXT_PUBLIC_API_URL}/api/signup`

      // Use type guard to narrow values
      let body: Record<string, string> = { email: values.email, password: values.password }

      if (type === 'sign-up') {
        const signUpValues = values as z.infer<typeof signUpSchema>
        body = {
          ...body,
          firstName: signUpValues.firstName,
          lastName: signUpValues.lastName
        }
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        credentials: "include",
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || `${type === 'sign-in' ? 'Login' : 'Signup'} failed`)
      }

      // Map backend response to frontend User interface
      const userData = {
        user_id: data.user.user_id,
        email: data.user.email,
        fullName: `${data.user.first_name || ''} ${data.user.last_name || ''}`.trim(),
        first_name: data.user.first_name,
        last_name: data.user.last_name
      }

      // Store user in context
      login(userData)

      setSuccess(`${type === 'sign-in' ? 'Login' : 'Signup'} successful!`)

      // Redirect after successful auth
      setTimeout(() => router.push("/"), 1000)

    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError("An unexpected error occurred")
      }
    } finally {
      setIsLoading(false)
    }
  }



  return (
    <div className="auth-form">
      {/* Form title */}
      <h1 className="form-title">
        {type === 'sign-in' ? 'Sign In' : 'Sign Up'}
      </h1>

      {/* Sign-in message */}
      {type === 'sign-in' && (
        <p className="text-sm text-gray-500 mb-2">
          Welcome back! Please enter your credentials to sign in.
        </p>
      )}

      {/* Sign-up message */}
      {type === 'sign-up' && (
        <p className="text-sm text-gray-500 mb-2">
          Start analysing your volleyball performance today!
        </p>
      )}

      {/* React Hook Form wrapper */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

          {/* Sign Up field */}
          {type === 'sign-up' && (
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem className="shad-form-item">
                    <FormLabel className="shad-form-label">First Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="First Name"
                        className="shad-input"
                        disabled={isLoading}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="shad-form-message" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem className="shad-form-item">
                    <FormLabel className="shad-form-label">Last Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Last Name"
                        className="shad-input"
                        disabled={isLoading}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="shad-form-message" />
                  </FormItem>
                )}
              />
            </div>
          )}

          {/* Email field */}
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem className="shad-form-item">
                <FormLabel className="shad-form-label">Email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    placeholder="Enter your email"
                    className="shad-input"
                    disabled={isLoading}
                    {...field}
                  />
                </FormControl>
                <FormMessage className="shad-form-message" />
              </FormItem>
            )}
          />

          {/* Password field */}
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem className="shad-form-item">
                <FormLabel className="shad-form-label">Password</FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    placeholder="Enter your password"
                    className="shad-input"
                    disabled={isLoading}
                    {...field}
                  />
                </FormControl>
                <FormMessage className="shad-form-message" />
              </FormItem>
            )}
          />

          {/* Confirm Password field (only for sign-up) */}
          {type === 'sign-up' && (
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem className="shad-form-item">
                  <FormLabel className="shad-form-label">Confirm Password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="Confirm your password"
                      className="shad-input"
                      disabled={isLoading}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="shad-form-message" />
                </FormItem>
              )}
            />
          )}

          {/* Submit button */}
          <Button
            type="submit"
            className="form-submit-button w-full"
            disabled={isLoading}
          >
            {isLoading ? "Loading..." : (type === 'sign-in' ? 'Sign In' : 'Sign Up')}
          </Button>
        </form>
      </Form>

      {/* Client-only messages to avoid hydration warnings */}
      {mounted && error && <p className="error-message">{error}</p>}
      {mounted && success && (
        <p className="body-2 mx-auto w-fit rounded-xl bg-green/10 px-8 py-4 text-center text-green">{success}</p>
      )}

      {/* Switch between sign-in and sign-up */}
      <p className="body-2 text-center text-light-100 mt-4">
        {type === 'sign-in' ? "Don't have an account? " : "Already have an account? "}
        <Link
          href={type === 'sign-in' ? '/sign-up' : '/sign-in'}
          className="text-brand font-medium"
        >
          {type === 'sign-in' ? 'Sign Up' : 'Sign In'}
        </Link>
      </p>
    </div>
  )
}

export default AuthForm