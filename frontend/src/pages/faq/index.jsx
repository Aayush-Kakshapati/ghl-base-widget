import { Link as RouterLink } from 'react-router-dom'
import Header from '../../components/common/Header'

function AccordionItem({ title, children }) {
  return (
    <details className="group border-b last:border-b-0">
      <summary className="list-none cursor-pointer py-4 flex items-center justify-between">
        <span className="text-sm font-medium text-gray-900">{title}</span>
        <span className="text-gray-400 group-open:rotate-180 transition-transform">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/></svg>
        </span>
      </summary>
      <div className="pb-4 text-sm text-gray-600">{children}</div>
    </details>
  )
}

const faqData = [
  {
    title: "General",
    questions: [
      {
        question: "What does the app do?",
        answer: (
          <div className="space-y-2">
            <p>
              The app lets you connect your Google Business Profile, sync its
              reviews, and showcase them in a fully customizable review widget.
              You choose a layout, style it to match your brand, and display
              your best reviews to build trust with visitors.
            </p>
          </div>
        ),
      },
      {
        question: "How do I get started?",
        answer: (
          <div className="space-y-2">
            <p>
              From the Dashboard, search for your business by name or address
              and connect it. Your Google reviews are fetched automatically.
              Then pick a widget layout, customize it in Layout Settings, and
              follow the Installation page to add the widget to your pages.
            </p>
          </div>
        ),
      },
      {
        question: "Where do the reviews come from?",
        answer: (
          <div className="space-y-2">
            <p>
              Reviews are pulled directly from your Google Business Profile
              listing. We store a copy of them so your widget loads quickly,
              along with each reviewer's name, photo, rating, and review text.
            </p>
          </div>
        ),
      },
      {
        question: "Can I connect more than one Google business?",
        answer: (
          <div className="space-y-2">
            <p>
              Each location can have one connected Google business at a time.
              To switch to a different business, disconnect the current one
              from the Dashboard first, then search for and connect the new
              one.
            </p>
          </div>
        ),
      },
    ],
  },
  {
    title: "Reviews & Syncing",
    questions: [
      {
        question: "How do I refresh my reviews?",
        answer: (
          <div className="space-y-2">
            <p>
              Open the Dashboard and use the refresh option on your connected
              business. The latest reviews are fetched from Google and your
              widget is updated with them.
            </p>
          </div>
        ),
      },
      {
        question: "Why don't I see all of my Google reviews?",
        answer: (
          <div className="space-y-2">
            <p>
              Two things control which reviews appear: what Google returns when
              we sync, and your widget preferences. Check your Layout Settings
              — the minimum rating filter, the &quot;only reviews with
              text&quot; option, and the maximum review count can all hide
              reviews from the widget.
            </p>
          </div>
        ),
      },
      {
        question: "Can I hide negative reviews?",
        answer: (
          <div className="space-y-2">
            <p>
              Yes. In Layout Settings, set a minimum rating (for example, 4
              stars and up) and only reviews at or above that rating will be
              shown in your widget.
            </p>
          </div>
        ),
      },
      {
        question: "Can I edit or delete an individual review?",
        answer: (
          <div className="space-y-2">
            <p>
              No — reviews come from Google and are shown as written, so they
              stay authentic. You can control which reviews appear using the
              rating, text, and count filters in Layout Settings.
            </p>
          </div>
        ),
      },
      {
        question: "What happens if I disconnect my business?",
        answer: (
          <div className="space-y-2">
            <p>
              Disconnecting removes the connected business and its stored
              reviews from the app, and your widget will no longer have real
              reviews to display. You can reconnect the same or a different
              business at any time and the reviews will be fetched again.
            </p>
          </div>
        ),
      },
    ],
  },
  {
    title: "Widgets & Customization",
    questions: [
      {
        question: "What widget layouts are available?",
        answer: (
          <div className="space-y-2">
            <p>
              You can choose from several layouts: List, Grid, Carousel,
              Floating, Card, and Rating Badge. Pick the one that fits your
              page from the Widget Layouts screen — you can switch layouts at
              any time.
            </p>
          </div>
        ),
      },
      {
        question: "What can I customize?",
        answer: (
          <div className="space-y-2">
            <p>
              Almost everything: background, text, star, and border colors;
              card padding and corner radius; font size and spacing; widget and
              item heights; animation type and speed; and for the floating
              widget, its position on the page.
            </p>
          </div>
        ),
      },
      {
        question: "How do I handle long review text?",
        answer: (
          <div className="space-y-2">
            <p>
              In Layout Settings you can choose how long reviews behave:
              truncate them at a character limit, add a &quot;read more&quot;
              toggle, or let the text scroll inside the card.
            </p>
          </div>
        ),
      },
      {
        question: "Will my changes go live immediately?",
        answer: (
          <div className="space-y-2">
            <p>
              The preview updates instantly as you adjust settings, and your
              changes are saved to the widget configuration when you save.
              Your installed widget uses the saved configuration.
            </p>
          </div>
        ),
      },
      {
        question: "Why does my widget preview show sample reviews?",
        answer: (
          <div className="space-y-2">
            <p>
              If no business is connected yet, or your connected business has
              no reviews that match your filters, the preview shows sample
              reviews so you can still see how the widget will look. Connect a
              business and sync its reviews to see real content.
            </p>
          </div>
        ),
      },
    ],
  },
  {
    title: "Installation",
    questions: [
      {
        question: "How do I install the widget?",
        answer: (
          <div className="space-y-2">
            <p>
              Open the Installation page to find your widget configuration
              values, such as your Location ID. Copy them and use them where
              the widget is embedded so it loads your reviews and your saved
              settings.
            </p>
          </div>
        ),
      },
      {
        question: "Why does the Installation page ask me to connect a business first?",
        answer: (
          <div className="space-y-2">
            <p>
              The widget has nothing to display until a Google business is
              connected and its reviews are synced. Connect your business from
              the Dashboard first, and the installation details will become
              available.
            </p>
          </div>
        ),
      },
    ],
  },
  {
    title: "Support",
    questions: [
      {
        question: "How do I get support for the app?",
        answer: (
          <div className="space-y-2">
            <p>
              You can reach us through the{" "}
              <RouterLink to="/custompage/contact" className="font-medium text-blue-600 hover:text-blue-700 hover:underline">
                Contact Us
              </RouterLink>{" "}
              page, or use the live chat in the app when available. Our team is
              happy to help with setup, customization, or any issues you run
              into.
            </p>
          </div>
        ),
      },
    ],
  },
];

function FAQ() {
  return (
    <div className="space-y-6">
      <Header
        title="Frequently Asked Questions"
        description="Find answers to common questions about the platform"
      />

      {faqData.map((section, sectionIndex) => (
        <div key={sectionIndex} className="bg-white border border-gray-200 rounded-lg shadow-sm">
          <div className="px-6 py-4 border-b text-gray-900 font-bold">{section.title}</div>
          <div className="px-6">
            {section.questions.map((item, i) => (
              <AccordionItem key={i} title={item.question}>{item.answer}</AccordionItem>
            ))}
          </div>
        </div>
      ))}

      {/* Still need help? */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900">Still need help?</h3>
        <p className="text-sm text-gray-600 mt-1">
          If you didn't find what you were looking for, our team can assist you directly.
          {' '}<RouterLink to="/custompage/contact" className="font-medium text-blue-600 hover:text-blue-700 hover:underline">Contact us</RouterLink>.
        </p>
      </div>
    </div>
  )
}

export default FAQ
