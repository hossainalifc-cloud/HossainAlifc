/* Genuine client reviews copied from the owner's Upwork profile (screenshots supplied by the owner).
   Text is kept exactly as the client wrote it. Upwork hides the client's name here, so each one is shown as
   "Upwork Client"; replace it with the real name any time in Admin -> Testimonials & Reviews.
   They are added once (marker meta.upworkReviewsSeeded) and can then be edited, hidden, unapproved or deleted. */
const R = (id, project, date, text) => ({id, project, client: 'Upwork Client', source: 'Upwork', date, rating: 5, text, status: 'published', enabled: true, isSample: false});
export const UPWORK_REVIEWS = [
  R('upwork-2026-08-kids-channel', 'YouTube Kids Channel Manager & SEO/Growth Expert', 'Aug 2026',
    "I’ve had a great experience working with Hossain. He’s professional, responsive, and genuinely takes the time to listen to my ideas and feedback. He has helped promote my YouTube channel and has been willing to make changes and try different strategies as we learn what works best. Communication has been excellent, and I really appreciate that he stays involved and follows the results instead of simply completing the job and disappearing. I’ve already seen growth in my channel and subscribers while working with him. I would definitely recommend Hossain to anyone looking for someone dependable and committed to helping grow their YouTube channel."),
  R('upwork-2026-07-content-research', 'YouTube Expert & Content Research Specialist', 'Jul 2026',
    "Fantastic YouTube Expert & Content Research Specialist! His research consistently uncovered high-potential content ideas that aligned perfectly with our audience and niche. He combined in-depth competitor analysis, trend research, and YouTube SEO to help us create videos that performed exceptionally well. Professional, detail-oriented, and highly reliable throughout the project. We saw noticeable improvements in views, audience retention, and overall channel growth. I highly recommend him and would gladly work with him again!"),
  R('upwork-2026-06-organic-growth', 'YouTube Channel Manager For Organic Growth', 'Jun 2026',
    "Outstanding work! Abu baker significantly improved my YouTube channel's organic growth through effective SEO, keyword research, title and thumbnail optimization, and content strategy. Communication was excellent, deadlines were always met, and the results exceeded expectations with increased views, watch time, and subscriber growth. Highly professional, proactive, and data-driven. I would definitely hire him again and highly recommend him to anyone looking to grow their YouTube channel organically."),
  R('upwork-2026-03-thumbnail', 'YouTube thumbnail guru for channel', 'Mar 2026',
    "Excellent! Highly recommend. If he is available, you are in luck and should hire him while you still can. Will work with him again for all similar projects."),
  R('upwork-2026-02-seo-expert', 'YouTube SEO Expert Needed for Channel Growth', 'Feb 2026',
    "Outstanding work! Very professional, responsive, and delivered excellent quality on time. Communication was smooth and the results exceeded expectations. Highly recommended!.")
];
