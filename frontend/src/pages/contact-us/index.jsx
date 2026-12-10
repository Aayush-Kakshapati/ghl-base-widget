import { ContactIcon } from '../../constants/icons.jsx'
import { useToast } from '../../providers/toast/useToast.js'
import { useSSO } from '../../providers/sso/useSSO.js'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { apiService } from '../../services/api.js'
import Header from '../../components/common/Header.jsx'

function Contact() {
  const {sso} = useSSO()
  const { notify } = useToast()
  const initialFormData = useMemo(() => ({
    name: '',
    email: '',
    message: '',
    phone: '',
    location: '',
    type: 'message',
  }), [])

  const contactTypes = [
    {
      label: 'Message',
      value: 'message',
    },
    {
      label: 'Feedback',
      value: 'feedback',
    },
    {
      label: 'Support',
      value: 'support',
    },
    {
      label: 'Report a bug',
      value: 'report_bug',
    },
    {
      label: 'Request a feature',
      value: 'request_feature',
    },
    {
      label: 'Other',
      value: 'other',
    },
  ]

  const [formData, setFormData] = useState(initialFormData)
  const [hasSubmitted, setHasSubmitted] = useState(false)


  const { mutate, isPending } = useMutation({
    mutationFn: apiService.submitContactForm,
    onSuccess: (resp) => {
      if (resp?.error) {
        notify(resp.error.message, 'error')
        return
      }
      notify('Form submitted successfully', 'success')
      setFormData(initialFormData)
      setHasSubmitted(false)
    },
    onError: (err) => {
      console.error(err)
      notify(err.message || 'Error submitting form', 'error')
    }
  })
  
  useEffect(() => {
    if (sso?.location_id) {
      setFormData(prev => ({ ...prev, location: sso.location_id }))
    }
  }, [sso])

  const handleFormChange = useCallback((e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }, [])

  const formErrors = useMemo(() => {
    const errors = {}
    if (!formData.name || formData.name.trim() === '') errors.name = 'Full name is required.'
    if (!formData.email || formData.email.trim() === '') errors.email = 'Email is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) errors.email = 'Enter a valid email address.'
    if (!formData.message || formData.message.trim() === '') errors.message = 'Message is required.'
    return errors
  }, [formData])

  const formIsValid = useMemo(() => Object.keys(formErrors).length === 0, [formErrors])

  const handleFormSubmit = useCallback(async (e) => {
    e.preventDefault()
    try {
      setHasSubmitted(true)
      if (!formIsValid) {
        notify('Please fill out all required fields correctly', 'error')
        return
      }
      mutate(formData)
    } catch (error) {
      console.error(error)
      notify('Error submitting form', 'error')
    }
  }, [formData, notify, formIsValid, mutate])


  return (
    <div className="space-y-6">
      <Header
        title="Contact Form"
        description="Get in touch with us"
      />

      <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
        {/* Card header */}
        <div className="flex items-start gap-3">
          <span className="text-gray-700 mt-1"><ContactIcon className="w-5 h-5" /></span>
          <div>
            <h3 className="text-xl font-semibold text-gray-900">Send us a message</h3>
            <p className="text-sm text-gray-500">Fill out the form below and we'll get back to you as soon as possible</p>
          </div>
        </div>

        {/* Form */}
        <form className="mt-6 space-y-5">
          {/* Name and Email */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Full Name <span className="text-red-600">*</span></label>
              <input name="name" value={formData.name} onChange={handleFormChange} required aria-required="true" aria-invalid={hasSubmitted && !!formErrors.name} className={`mt-1 w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500 ${hasSubmitted && formErrors.name ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'}`} placeholder="John Doe" />
              {hasSubmitted && formErrors.name && (<p className="mt-1 text-xs text-red-600">{formErrors.name}</p>)}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Email Address <span className="text-red-600">*</span></label>
              <input name="email" value={formData.email} onChange={handleFormChange} type="email" required aria-required="true" aria-invalid={hasSubmitted && !!formErrors.email} className={`mt-1 w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500 ${hasSubmitted && formErrors.email ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'}`} placeholder="john@example.com" />
              {hasSubmitted && formErrors.email && (<p className="mt-1 text-xs text-red-600">{formErrors.email}</p>)}
            </div>
          </div>

          {/* Phone Number and Contact Type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Phone Number</label>
              <input name="phone" value={formData.phone} onChange={handleFormChange} type="tel" className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500" placeholder="123-456-7890" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Contact Type <span className="text-red-600">*</span></label>
              <select name="type" value={formData.type} onChange={handleFormChange} required aria-required="true" aria-invalid={hasSubmitted && !!formErrors.type} className={`mt-1 w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500 ${hasSubmitted && formErrors.type ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'}`}>
                {contactTypes.map((type) => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
              {hasSubmitted && formErrors.type && (<p className="mt-1 text-xs text-red-600">{formErrors.type}</p>)}
            </div>
          </div>

          {/* Message */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Message <span className="text-red-600">*</span></label>
            <textarea name="message" value={formData.message} onChange={handleFormChange} rows="6" required aria-required="true" aria-invalid={hasSubmitted && !!formErrors.message} className={`mt-1 w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500 ${hasSubmitted && formErrors.message ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'}`} placeholder="Tell us more about your inquiry..." />
            {hasSubmitted && formErrors.message && (<p className="mt-1 text-xs text-red-600">{formErrors.message}</p>)}
          </div>

          <button type="button" onClick={handleFormSubmit} disabled={isPending || !sso?.location_id} className={`inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium ${isPending ? 'bg-gray-400 cursor-not-allowed' : 'bg-gray-900 hover:bg-black'} text-white`}>
            {isPending ? 'Sending...' : !sso?.location_id ? 'Location could not be determined' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default Contact


