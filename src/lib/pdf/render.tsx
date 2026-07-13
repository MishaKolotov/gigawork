import {
  Document,
  Page,
  View,
  Text,
  StyleSheet,
  renderToBuffer,
} from '@react-pdf/renderer';
import type { TailoredCv } from '@/lib/cv/types';

const ACCENT = '#0d7d77';
const TEXT = '#1a1a1a';
const MUTED = '#555555';
const BORDER = '#cccccc';

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingBottom: 40,
    paddingHorizontal: 40,
    fontFamily: 'Helvetica',
    fontSize: 10,
    lineHeight: 1.4,
    color: TEXT,
  },
  name: {
    fontSize: 22,
    fontFamily: 'Helvetica-Bold',
    color: ACCENT,
  },
  jobTitle: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    color: TEXT,
    marginTop: 2,
  },
  contactLine: {
    fontSize: 9,
    color: MUTED,
    marginTop: 4,
  },
  sectionHeading: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: ACCENT,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 6,
    paddingBottom: 3,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    borderBottomStyle: 'solid',
  },
  paragraph: {
    marginBottom: 4,
  },
  skills: {
    color: TEXT,
  },
  expItem: {
    marginBottom: 8,
  },
  expHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  expCompany: {
    fontFamily: 'Helvetica-Bold',
    color: TEXT,
    flexShrink: 1,
    paddingRight: 8,
  },
  expMeta: {
    fontSize: 9,
    color: MUTED,
    textAlign: 'right',
    flexShrink: 0,
  },
  bulletRow: {
    flexDirection: 'row',
    marginTop: 2,
  },
  bulletDot: {
    width: 10,
    color: ACCENT,
  },
  bulletText: {
    flex: 1,
  },
  projectItem: {
    marginBottom: 3,
  },
  projectName: {
    fontFamily: 'Helvetica-Bold',
  },
  // Cover letter
  clHeader: {
    marginBottom: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    borderBottomStyle: 'solid',
  },
  clBody: {
    marginBottom: 10,
  },
  highlightsBox: {
    marginTop: 10,
    paddingTop: 6,
    paddingBottom: 6,
    paddingLeft: 10,
    paddingRight: 10,
    borderLeftWidth: 2,
    borderLeftColor: ACCENT,
    borderLeftStyle: 'solid',
    backgroundColor: '#f2f7f7',
  },
  highlightLine: {
    fontSize: 10,
    lineHeight: 1.45,
    color: '#111111',
  },
});

function CvDocument({ cv }: { cv: TailoredCv }) {
  const contactParts = [cv.location, cv.email, cv.phone, cv.linkedin, cv.github].filter(
    (p): p is string => Boolean(p),
  );
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View>
          <Text style={styles.name}>{cv.name}</Text>
          <Text style={styles.jobTitle}>{cv.title}</Text>
          <Text style={styles.contactLine}>{contactParts.join('  ·  ')}</Text>
        </View>

        {cv.highlights && cv.highlights.length > 0 && (
          <View style={styles.highlightsBox} wrap={false}>
            {cv.highlights.map((h, i) => (
              <Text key={i} style={styles.highlightLine}>
                ✓  {h}
              </Text>
            ))}
          </View>
        )}

        <Text style={styles.sectionHeading}>Summary</Text>
        <Text style={styles.paragraph}>{cv.summary}</Text>

        <Text style={styles.sectionHeading}>Skills</Text>
        <Text style={styles.skills}>{cv.skills.join(' · ')}</Text>

        <Text style={styles.sectionHeading}>Experience</Text>
        {cv.experience.map((exp, i) => (
          <View key={i} style={styles.expItem} wrap={false}>
            <View style={styles.expHeaderRow}>
              <Text style={styles.expCompany}>
                {exp.company} — {exp.title}
              </Text>
              <Text style={styles.expMeta}>
                {[exp.period, exp.location].filter(Boolean).join(' · ')}
              </Text>
            </View>
            {exp.bullets.map((bullet, j) => (
              <View key={j} style={styles.bulletRow}>
                <Text style={styles.bulletDot}>•</Text>
                <Text style={styles.bulletText}>{bullet}</Text>
              </View>
            ))}
          </View>
        ))}

        <Text style={styles.sectionHeading}>Projects</Text>
        {cv.projects.map((project, i) => (
          <View key={i} style={styles.projectItem}>
            <Text>
              <Text style={styles.projectName}>{project.name}</Text>
              {' — '}
              {project.description}
            </Text>
          </View>
        ))}

        <Text style={styles.sectionHeading}>Education</Text>
        <Text style={styles.paragraph}>{cv.education}</Text>

        <Text style={styles.sectionHeading}>Languages</Text>
        <Text>{cv.languages}</Text>
      </Page>
    </Document>
  );
}

function CoverLetterDocument({
  name,
  contactLine,
  body,
}: {
  name: string;
  contactLine: string;
  body: string;
}) {
  const paragraphs = body.split('\n\n');
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.clHeader}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.contactLine}>{contactLine}</Text>
        </View>
        {paragraphs.map((para, i) => (
          <Text key={i} style={styles.clBody}>
            {para}
          </Text>
        ))}
      </Page>
    </Document>
  );
}

export function renderCvPdf(cv: TailoredCv): Promise<Uint8Array> {
  return renderToBuffer(<CvDocument cv={cv} />);
}

export function renderCoverLetterPdf(opts: {
  name: string;
  contactLine: string;
  body: string;
}): Promise<Uint8Array> {
  return renderToBuffer(
    <CoverLetterDocument
      name={opts.name}
      contactLine={opts.contactLine}
      body={opts.body}
    />,
  );
}
