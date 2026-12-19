import mongoose, { Schema } from 'mongoose';
import type { PublicationInput } from '@/types';

const publicationSchema = new Schema<PublicationInput>({
  title: { type: String, required: true, trim: true },
  authors: {
    type: [{ type: String, required: true, trim: true }],
    validate: (authors: string[]) => authors.length > 0,
  },
  venue: { type: String, required: true, trim: true },
  link: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
});

const Publication =
  (mongoose.models.Publication as mongoose.Model<PublicationInput> | undefined) ??
  mongoose.model<PublicationInput>('Publication', publicationSchema);

export default Publication;
