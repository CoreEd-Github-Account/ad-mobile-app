import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AdTalentApplyView } from './AdTalentApplyView';
import { AdTalentHubView } from './AdTalentHubView';
import { AdTalentJobDetailView } from './AdTalentJobDetailView';
import { AdTalentPostJobView } from './AdTalentPostJobView';
import { ADTALENT_JOBS, AdTalentJob } from './adTalentData';
import {
  addPostedTalentJob,
  markJobApplied,
  refreshAdTalentData,
  toggleSavedJob,
  useAdTalentJobState,
} from './adTalentStore';

interface Props {
  onBack: (source?: 'hardware' | 'button' | 'gesture', slid?: boolean) => void;
  onOpenNotifications?: () => void;
  /** Opens straight on this job's details (used by My Jobs). */
  initialJobId?: string;
  /** Opens straight on the Post Job form without the hub (used inside modal). */
  initialPostOpen?: boolean;
  /** Opens the Post Job form on top of the AdTalent hub when mounting. */
  startWithPostOverlay?: boolean;
  /** Increments when the floating '+' button is tapped on AdTalent. */
  postRequestKey?: number;
  renderPreviousScreen?: () => React.ReactNode;
}

/** AdTalent module: Jobs hub -> Job details -> Apply, plus Post Job overlay via floating '+'. */
export const AdTalentFlowView: React.FC<Props> = ({
  onBack,
  onOpenNotifications,
  initialJobId,
  initialPostOpen = false,
  startWithPostOverlay = false,
  postRequestKey = 0,
  renderPreviousScreen,
}) => {
  const { jobs: remoteJobs, locations, saved: savedIds, applied: appliedIds, posted } = useAdTalentJobState();
  const [enteredViaJob] = useState(Boolean(initialJobId));
  const [enteredViaPost] = useState(initialPostOpen);
  const [job, setJob] = useState<AdTalentJob | null>(
    () => [...remoteJobs, ...posted, ...ADTALENT_JOBS].find((j) => j.id === initialJobId) ?? null,
  );
  useEffect(() => {
    refreshAdTalentData();
  }, []);
  useEffect(() => {
    if (initialJobId && !job) {
      const found = [...remoteJobs, ...posted, ...ADTALENT_JOBS].find((j) => j.id === initialJobId);
      if (found) setJob(found);
    }
  }, [initialJobId, job, remoteJobs, posted]);
  const [applyOpen, setApplyOpen] = useState(false);
  const [postOpen, setPostOpen] = useState(initialPostOpen || startWithPostOverlay);
  const seenPostKey = useRef(postRequestKey);
  useEffect(() => {
    if (postRequestKey && postRequestKey !== seenPostKey.current) {
      seenPostKey.current = postRequestKey;
      setApplyOpen(false);
      setJob(null);
      setPostOpen(true);
    }
  }, [postRequestKey]);
  const toggleSave = toggleSavedJob;

  return (
    <View style={styles.root}>
      {enteredViaJob || enteredViaPost ? null : (
        <AdTalentHubView
          onBack={onBack}
          backEnabled={!job && !postOpen}
          onOpenJob={setJob}
          savedIds={savedIds}
          appliedIds={appliedIds}
          postedJobs={posted}
          remoteJobs={remoteJobs}
          remoteLocations={locations}
          onToggleSave={toggleSave}
          onOpenNotifications={onOpenNotifications}
          renderPreviousScreen={renderPreviousScreen}
        />
      )}

      {postOpen ? (
        <View style={StyleSheet.absoluteFill}>
          <AdTalentPostJobView
            onBack={(source, slid) => {
              if (enteredViaPost) {
                onBack(source, slid);
                return;
              }
              setPostOpen(false);
            }}
            onSubmitJob={(created) => {
              addPostedTalentJob(created);
              if (enteredViaPost) {
                onBack();
                return;
              }
              setPostOpen(false);
            }}
            onOpenNotifications={onOpenNotifications}
          />
        </View>
      ) : null}

      {job ? (
        <View style={StyleSheet.absoluteFill}>
          <AdTalentJobDetailView
            job={job}
            saved={savedIds.has(job.id)}
            applied={appliedIds.has(job.id)}
            onBack={(source, slid) => {
              setApplyOpen(false);
              if (enteredViaJob) {
                onBack(source, slid);
                return;
              }
              setJob(null);
            }}
            onToggleSave={() => toggleSave(job.id)}
            onApply={() => setApplyOpen(true)}
            renderPreviousScreen={enteredViaJob ? renderPreviousScreen : () => null}
          />
        </View>
      ) : null}

      {job && applyOpen ? (
        <View style={StyleSheet.absoluteFill}>
          <AdTalentApplyView
            job={job}
            onBack={() => setApplyOpen(false)}
            onSubmitted={() => markJobApplied(job.id)}
            onDone={() => {
              setApplyOpen(false);
              if (enteredViaJob) {
                onBack();
                return;
              }
              setJob(null);
            }}
          />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
});
