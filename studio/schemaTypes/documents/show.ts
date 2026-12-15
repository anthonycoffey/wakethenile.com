import {defineType, defineField} from 'sanity'

/**
 * Tour date. Replaces the WordPress ACF `show` CPT and the plugin's
 * "Show Fields" Gutenberg blocks (venue-name, show-date, tickets-link,
 * city-state, google-map). "Upcoming vs past" is derived from `date` in
 * GROQ at build time (no auto-publish hook needed).
 */
export const show = defineType({
  name: 'show',
  title: 'Show',
  type: 'document',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string', validation: (Rule) => Rule.required()}),
    defineField({
      name: 'date',
      title: 'Date & time',
      type: 'datetime',
      options: {dateFormat: 'MMM D, YYYY', timeFormat: 'h:mm a'},
      validation: (Rule) => Rule.required(),
    }),
    defineField({name: 'venueName', title: 'Venue name', type: 'string'}),
    defineField({name: 'city', title: 'City', type: 'string'}),
    defineField({name: 'state', title: 'State', type: 'string'}),
    defineField({
      name: 'ticketsUrl',
      title: 'Tickets URL',
      type: 'url',
      validation: (Rule) => Rule.uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'ticketsLabel',
      title: 'Tickets button label',
      type: 'string',
      initialValue: 'Get Tickets',
    }),
    defineField({
      name: 'location',
      title: 'Venue location (map)',
      type: 'geopoint',
      description: 'Drives the venue map + directions link.',
    }),
    defineField({name: 'soldOut', title: 'Sold out', type: 'boolean', initialValue: false}),
    // Show popup (/shows): a show with a flyer opens a popup with the flyer
    // and these details when its row is clicked. See
    // docs/specs/active/jan30-new-years-revolution.md.
    defineField({
      name: 'flyer',
      title: 'Flyer',
      type: 'image',
      description: 'Portrait show flyer. When set, clicking the show on /shows opens a popup with it.',
      fields: [defineField({name: 'alt', title: 'Alt text', type: 'string'})],
    }),
    defineField({
      name: 'presentedBy',
      title: 'Presented by',
      type: 'string',
      description: 'e.g. "Fight Opera & Casbah" — shown as "… present" above the title.',
    }),
    defineField({
      name: 'billing',
      title: 'Billing line',
      type: 'string',
      description: 'e.g. "Special music performance by Wake the Nile".',
    }),
    defineField({
      name: 'tagline',
      title: 'Tagline',
      type: 'string',
      description: 'Short closing line, e.g. "Make it a year to dismember!".',
    }),
    defineField({
      name: 'timesText',
      title: 'Times',
      type: 'string',
      description: 'e.g. "Doors 7 PM · 8 PM – Midnight".',
    }),
    defineField({
      name: 'address',
      title: 'Venue address',
      type: 'string',
      description: 'Street address; also used for the Get Directions link.',
    }),
    defineField({name: 'seo', title: 'SEO', type: 'seo'}),
  ],
  orderings: [
    {title: 'Date (soonest)', name: 'dateAsc', by: [{field: 'date', direction: 'asc'}]},
    {title: 'Date (latest)', name: 'dateDesc', by: [{field: 'date', direction: 'desc'}]},
  ],
  preview: {
    select: {title: 'title', date: 'date', city: 'city', state: 'state'},
    prepare({title, date, city, state}) {
      const when = date ? new Date(date).toLocaleDateString() : 'TBD'
      const where = [city, state].filter(Boolean).join(', ')
      return {title, subtitle: `${when}${where ? ' · ' + where : ''}`}
    },
  },
})
