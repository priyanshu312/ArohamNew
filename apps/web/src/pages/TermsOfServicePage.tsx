import { PolicyLayout } from "@/components/site/PolicyLayout";
import { useSeo, STATIC_PAGES } from "@/seo";

export function TermsOfServicePage() {
  useSeo(STATIC_PAGES["/terms"]);
  const sections = [
    {
      title: "UPDATION",
      content:
        "The Website may update/amend/modify these Terms of Usage from time to time. The User is responsible to check and go through the Terms of Usage periodically to remain in compliance with these terms before you access the website or avail services made available on the website of Ishavya."
    },
    {
      title: "USER CONSENT",
      content:
        "By accessing or downloading the Website and using it, you ('Member', 'You', 'Your') indicate that you understand the terms and unconditionally & expressly consent to the Terms of Usage of this Website and agree to abide by them. If you do not agree with the Terms of Usage, please do not click on the 'I AGREE' button. Your use and continued usage of the Website shall signify your acceptance of the terms of usage and your agreement to be legally bound by the same."
    },
    {
      title: "GENERAL DESCRIPTION",
      content:
        "The Website is an internet-based portal providing a platform for obtaining astrological content, reports, telephone/chat consultations, and temple-energized Vedic products (including Rudraksha, Yantras, Gemstones, and Crystals). Services consist of either Free Services, Paid Services, or a combination of the two."
    },
    {
      title: "REGISTRATION AND ELIGIBILITY",
      content:
        "By using this website, you agree that you are over the age of 18 years and are allowed to enter into a legally binding contract under the Indian Contract Act, 1872. You agree to provide current, complete, and accurate registration data and maintain the secrecy and confidentiality of your account password."
    },
    {
      title: "ASTROLOGICAL CONSULTATIONS & SERVICE PROVIDERS",
      content:
        "Service providers listed on Ishavya operate in their personal capacity when offering predictions, advice, and consultations. Astrological consultations are intended solely for personal insight and reflection and do not constitute medical, legal, or financial advice."
    },
    {
      title: "WEBSITE CONTENT & SPIRITUAL PRODUCTS",
      content:
        "All sacred items sold on Ishavya undergo traditional Vedic energization (Pran Pratishtha) by qualified Pandits. Ishavya makes no warranties regarding specific medical, financial, or personal outcomes from spiritual advice or product usage."
    },
    {
      title: "PRIVACY POLICY",
      content:
        "By using Ishavya, you acknowledge and consent to the collection and use of your personal data as outlined in our Privacy Policy, in compliance with the Information Technology Act, 2000 and applicable data protection laws."
    },
    {
      title: "DELIVERY, CANCELLATION AND REFUND",
      content:
        "No refund shall be processed once an order reaches the processing or assigned stage. Please refer to our Return & Refund Policy for complete guidelines on eligible product returns and transit replacements."
    },
    {
      title: "USER OBLIGATIONS & PROHIBITED CONDUCT",
      content:
        "Users agree not to post, publish, or transmit any false, misleading, defamatory, offensive, or unlawful content. Commercial exploitation, reverse engineering, scraping, or interfering with system security is strictly prohibited."
    },
    {
      title: "BANK ACCOUNT & PAYMENT INFORMATION",
      content:
        "Payments on Ishavya are processed through authorized, secure third-party payment gateways. Users represent and warrant that they possess lawful authority to use the credit/debit card or banking credentials provided during payment."
    },
    {
      title: "DISCLAIMER / LIMITATION OF LIABILITY / WARRANTY",
      content:
        "The Website and all services are provided on an 'as is' basis. Ishavya's total cumulative liability to any user for any cause whatsoever will at all times be limited to the amount paid by the user to the Website for the specific service or product."
    },
    {
      title: "INDEMNIFICATION & PROPRIETARY RIGHTS",
      content:
        "You agree to indemnify, defend, and hold harmless Ishavya, its officers, directors, and partners from any third-party claims arising from your breach of these terms. All content, designs, and text are proprietary property of Ishavya."
    },
    {
      title: "GOVERNING LAW & JURISDICTION",
      content:
        "These Terms of Usage shall be governed by and construed in accordance with the laws of India. Any disputes arising hereunder shall be subject to the exclusive jurisdiction of the courts located in Varanasi, Uttar Pradesh, India."
    }
  ];

  return (
    <PolicyLayout title="Terms of " accent="use" crumb="Terms of use" lede="The agreement that governs your use of Ishavya." updated="30 November 2026">

          
          {/* Preamble */}
          <div>
            <p>
              This website is owned and operated by Ishavya ("us", "We", "the Company" or "Ishavya" which also includes its affiliates) (<a href="mailto:support@ishavya.com">support@ishavya.com</a>). The Platform may be provided or be accessible via multiple websites or applications whether owned and/or operated by us or by third parties, including, without limitation, the website <a href="https://ishavya.com">ishavya.com</a> and its related apps.
            </p>
            <p>
              Following Terms and Conditions (the "Agreement") govern your access and use of our online platform through which consulting, information related to Indian Astrology, temple-energized products and other allied spiritual sciences (collectively, the "Spiritual Advisory Services") are administered and accessible to any person.
            </p>
            <p>
              By accessing or using the Platform, you are entering into this Agreement. You should read this Agreement carefully before starting to use the Platform. If you do not agree to be bound to any term of this Agreement, you must not access the Platform.
            </p>
            <p>
              When the terms "we", "us", "our" or similar are used in this Agreement, they refer to any company that owns and operates the Platform (the "Company").
            </p>
          </div>

          {/* Emergency notice */}
          <div className="callout">
            <p>
              IF YOU ARE THINKING ABOUT HARMING YOURSELF OR OTHERS OR IF YOU FEEL THAT ANY OTHER PERSON MAY BE IN ANY DANGER OR IF YOU HAVE ANY MEDICAL EMERGENCY, YOU MUST IMMEDIATELY CALL THE POLICE OR A SUICIDE PREVENTION HELPLINE AND NOTIFY THEM. THE PLATFORM IS NOT DESIGNED FOR USE IN ANY OF THE AFOREMENTIONED CASES AND THE SERVICE PROVIDERS CANNOT PROVIDE THE ASSISTANCE REQUIRED IN ANY OF THE AFOREMENTIONED CASES. IF YOU PROCEED TO USE THE PLATFORM NOTWITHSTANDING THIS NOTICE, YOU DO SO ENTIRELY AT YOUR OWN RISK.
            </p>
            <p>
              THE PLATFORM IS NOT INTENDED FOR THE PROVISION OF CLINICAL DIAGNOSIS REQUIRING AN IN-PERSON EVALUATION. IT IS ALSO NOT INTENDED FOR ANY INFORMATION REGARDING WHICH DRUGS OR MEDICAL TREATMENT MAY BE APPROPRIATE FOR YOU, AND YOU SHOULD DISREGARD ANY SUCH ADVICE IF DELIVERED THROUGH THE PLATFORM.
            </p>
            <p>
              DO NOT DISREGARD, AVOID, OR DELAY IN OBTAINING IN-PERSON CARE FROM YOUR DOCTOR OR OTHER QUALIFIED PROFESSIONAL BECAUSE OF INFORMATION OR ADVICE YOU RECEIVED THROUGH THE PLATFORM.
            </p>
          </div>

          {/* Sections starting with UPDATION */}
          <div>
            {sections.map((sec) => (
              <section key={sec.title}>
                <h2>
                  {sec.title}
                </h2>
                <p>
                  {sec.content}
                </p>
              </section>
            ))}
          </div>

          {/* Section: Contact Information without number 16 */}
          <section>
            <h2>
              Contact Information
            </h2>
            <p>
              If you have any questions about these Terms of Service, please contact us at:
            </p>
            <div>
              <p>Ishavya</p>
              <p>
                Email: <a href="mailto:support@ishavya.com">support@ishavya.com</a>
              </p>
            </div>
          </section>
    </PolicyLayout>
  );
}
