import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  useNavigate,
} from 'react-router-dom';

import toast from 'react-hot-toast';

import {
  Check,
  Camera,
  Upload,
} from 'lucide-react';

import api from '../lib/api';

import { supabase } from '../lib/supabaseClient';

import Navbar from '../components/Navbar';

import ApplicationStepNav from '../components/ApplicationStepNav';

import {
  useAuth,
} from '../context/AuthContext';

const CHECKLIST = [
  'Use a well-lit place',
  'Keep your face inside the frame',
  'Remove sunglasses',
  'Look directly at the camera',
];

const CHECK_STEPS = [
  'Face detected',
  'Image quality good',
  'Verification submitted',
];

export default function Selfie() {
  const {
    user,
  } = useAuth();

  const navigate =
    useNavigate();

  const videoRef =
    useRef(null);

  const canvasRef =
    useRef(null);

  const streamRef =
    useRef(null);

  const objectUrlRef =
    useRef(null);

  const [
    applicationId,
    setApplicationId,
  ] = useState(null);

  const [
    stage,
    setStage,
  ] = useState('intro');

  const [
    checks,
    setChecks,
  ] = useState([]);

  const [
    capturedUrl,
    setCapturedUrl,
  ] = useState(null);

  const [
    cameraError,
    setCameraError,
  ] = useState('');

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    submitting,
    setSubmitting,
  ] = useState(false);

  useEffect(() => {
    let cancelled = false;

    api
      .get(
        '/applications/me'
      )
      .then(
        ({
          data,
        }) => {
          if (
            cancelled
          ) {
            return;
          }

          const application =
            data.activeApplication ||
            data.application;

          if (!application) {
            navigate(
              '/dashboard',
              {
                replace: true,
              }
            );

            return;
          }

          setApplicationId(
            application.id
          );
        }
      )
      .catch(
        (error) => {
          if (
            cancelled
          ) {
            return;
          }

          toast.error(
            error.response?.data
              ?.error ||
              'Could not load your application'
          );

          navigate(
            '/dashboard',
            {
              replace: true,
            }
          );
        }
      )
      .finally(() => {
        if (
          !cancelled
        ) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;

      stop();

      if (
        objectUrlRef.current
      ) {
        URL.revokeObjectURL(
          objectUrlRef.current
        );
      }
    };
  }, [
    navigate,
  ]);

  function stop() {
    if (
      streamRef.current
    ) {
      streamRef.current
        .getTracks()
        .forEach(
          (track) =>
            track.stop()
        );

      streamRef.current =
        null;
    }

    if (
      videoRef.current
    ) {
      videoRef.current.srcObject =
        null;
    }
  }

  async function camera() {
    setCameraError('');

    if (
      !applicationId
    ) {
      toast.error(
        'Application is still loading'
      );

      return;
    }

    if (
      !window.isSecureContext &&
      location.hostname !==
        'localhost'
    ) {
      setCameraError(
        'Camera access requires HTTPS.'
      );

      return;
    }

    if (
      !navigator.mediaDevices
        ?.getUserMedia
    ) {
      setCameraError(
        'This browser does not expose camera access. Use upload instead.'
      );

      return;
    }

    try {
      stop();

      const stream =
        await navigator.mediaDevices.getUserMedia(
          {
            video: {
              facingMode:
                'user',
            },

            audio: false,
          }
        );

      streamRef.current =
        stream;

      setStage(
        'camera'
      );

      requestAnimationFrame(
        () => {
          if (
            videoRef.current
          ) {
            videoRef.current.srcObject =
              stream;

            videoRef.current
              .play()
              .catch(
                () => {}
              );
          }
        }
      );
    } catch (error) {
      const message =
        error?.name ===
        'NotAllowedError'
          ? 'Camera permission was blocked. Allow camera access for this site or use upload instead.'
          : error?.name ===
              'NotFoundError'
            ? 'No camera was found. Use upload instead.'
            : `Camera could not be opened (${
                error?.name ||
                'unknown error'
              }). Use upload instead.`;

      setCameraError(
        message
      );

      toast.error(
        'Camera could not be opened — upload is available.'
      );
    }
  }

  function setPreviewUrl(
    blob
  ) {
    if (
      objectUrlRef.current
    ) {
      URL.revokeObjectURL(
        objectUrlRef.current
      );
    }

    const url =
      URL.createObjectURL(
        blob
      );

    objectUrlRef.current =
      url;

    setCapturedUrl(
      url
    );
  }

  function capture() {
    const video =
      videoRef.current;

    const canvas =
      canvasRef.current;

    if (
      !video?.videoWidth ||
      !canvas
    ) {
      toast.error(
        'Camera is not ready yet'
      );

      return;
    }

    canvas.width =
      video.videoWidth;

    canvas.height =
      video.videoHeight;

    const context =
      canvas.getContext(
        '2d'
      );

    if (!context) {
      return;
    }

    context.save();

    context.translate(
      canvas.width,
      0
    );

    context.scale(
      -1,
      1
    );

    context.drawImage(
      video,
      0,
      0
    );

    context.restore();

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          toast.error(
            'Could not capture photo'
          );

          return;
        }

        setPreviewUrl(
          blob
        );

        stop();

        run(
          blob
        );
      },
      'image/jpeg',
      0.9
    );
  }

  async function upload(
    event
  ) {
    const file =
      event.target.files?.[0];

    if (!file) {
      return;
    }

    if (
      !file.type.startsWith(
        'image/'
      )
    ) {
      toast.error(
        'Please upload an image'
      );

      return;
    }

    if (
      file.size >
      8 * 1024 * 1024
    ) {
      toast.error(
        'Keep the photo under 8 MB'
      );

      return;
    }

    setPreviewUrl(
      file
    );

    await run(
      file
    );
  }

  async function run(
    blob
  ) {
    if (
      !applicationId ||
      !user?.id
    ) {
      toast.error(
        'Your application session is not ready yet.'
      );

      return;
    }

    setStage(
      'checking'
    );

    setChecks([]);

    for (
      const step of
        CHECK_STEPS
    ) {
      await new Promise(
        (resolve) =>
          setTimeout(
            resolve,
            700
          )
      );

      setChecks(
        (current) => [
          ...current,
          step,
        ]
      );
    }

    setSubmitting(
      true
    );

    try {
      const extension =
        blob.type ===
        'image/png'
          ? 'png'
          : 'jpg';

      const path =
        `${user.id}/${applicationId}/${Date.now()}.${extension}`;

      const {
        error:
          uploadError,
      } =
        await supabase.storage
          .from(
            'selfies'
          )
          .upload(
            path,
            blob,
            {
              contentType:
                blob.type,

              upsert:
                false,
            }
          );

      if (
        uploadError
      ) {
        throw uploadError;
      }

      /*
       * Save the selfie metadata and move the application
       * to under_review through the backend.
       */
      await api.post(
        '/selfie/submit',
        {
          applicationId,
          photoUrl:
            path,
        }
      );

      setStage(
        'done'
      );

      toast.success(
        'Selfie submitted successfully'
      );
    } catch (error) {
      console.error(
        'Selfie submission error:',
        error
      );

      toast.error(
        error.response?.data
          ?.error ||
          error.message ||
          'Could not submit photo'
      );

      setStage(
        'intro'
      );
    } finally {
      setSubmitting(
        false
      );
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory">
        <Navbar />

        <p className="text-center text-muted mt-20">
          Loading your verification…
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />

      <main className="max-w-lg mx-auto px-6 pt-12 pb-24">
        <ApplicationStepNav
          applicationId={
            applicationId
          }
          previousRoute="/apply/declaration"
          persistBack
        />

        {stage ===
          'intro' && (
          <>
            <p className="text-xs text-teal font-semibold uppercase tracking-wide mb-2">
              Final verification
            </p>

            <h1 className="text-2xl mb-2">
              Let's verify that you're really you
            </h1>

            <p className="text-muted text-sm mb-6 leading-6">
              Use your camera or upload
              a recent photo. The image
              is stored in the private
              Supabase Storage bucket
              for admin review.
            </p>

            <div className="card space-y-5">
              <div className="rounded-xl border border-teal/20 bg-teal/5 px-4 py-4">
                <p className="text-sm font-semibold text-teal mb-1">
                  Why we need your camera
                </p>

                <p className="text-xs text-muted leading-5">
                  Your camera is required
                  for identity verification.
                  In this technical challenge
                  the actual face match is
                  simulated.
                </p>
              </div>

              <div>
                <p className="text-sm font-semibold text-navy mb-3">
                  For the best result
                </p>

                <ul className="space-y-2.5">
                  {CHECKLIST.map(
                    (item) => (
                      <li
                        key={
                          item
                        }
                        className="flex items-center gap-2 text-sm text-ink"
                      >
                        <span className="w-6 h-6 rounded-full bg-success/10 flex items-center justify-center shrink-0">
                          <Check
                            size={
                              14
                            }
                            className="text-success"
                          />
                        </span>

                        {item}
                      </li>
                    )
                  )}
                </ul>
              </div>

              {cameraError && (
                <div className="rounded-xl border border-error/20 bg-error/5 px-4 py-3 text-sm text-error">
                  {cameraError}
                </div>
              )}

              <button
                type="button"
                onClick={
                  camera
                }
                disabled={
                  submitting
                }
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                <Camera
                  size={18}
                />

                Allow camera & start verification
              </button>

              <div className="relative py-1">
                <div className="h-px bg-border" />

                <span className="absolute left-1/2 -translate-x-1/2 -top-2 bg-white px-2 text-xs text-muted">
                  OR
                </span>
              </div>

              <label className="btn-secondary w-full flex items-center justify-center gap-2 cursor-pointer">
                <Upload
                  size={18}
                />

                Upload a photo

                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={
                    upload
                  }
                  className="hidden"
                  disabled={
                    submitting
                  }
                />
              </label>
            </div>
          </>
        )}

        {stage ===
          'camera' && (
          <>
            <p className="text-xs text-teal font-semibold uppercase tracking-wide mb-2">
              Identity check
            </p>

            <h1 className="text-2xl mb-2">
              Center your face in the frame
            </h1>

            <p className="text-muted text-sm mb-5">
              Look directly at the
              camera and make sure
              your face is clearly
              visible.
            </p>

            <div className="card">
              <div className="relative overflow-hidden rounded-xl bg-navy aspect-square">
                <video
                  ref={
                    videoRef
                  }
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover scale-x-[-1]"
                />

                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-52 h-64 rounded-[50%] border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.25)]" />
                </div>
              </div>

              <button
                type="button"
                onClick={
                  capture
                }
                className="btn-primary w-full mt-4"
              >
                Capture photo
              </button>

              <button
                type="button"
                onClick={() => {
                  stop();
                  setStage(
                    'intro'
                  );
                }}
                className="btn-secondary w-full mt-2"
              >
                Cancel
              </button>
            </div>
          </>
        )}

        {stage ===
          'checking' && (
          <>
            <p className="text-xs text-teal font-semibold uppercase tracking-wide mb-2">
              Final verification
            </p>

            <h1 className="text-2xl mb-2">
              Checking…
            </h1>

            <p className="text-muted text-sm mb-5">
              Please wait while we
              verify your photo.
            </p>

            <div className="card space-y-5">
              {capturedUrl && (
                <img
                  src={
                    capturedUrl
                  }
                  alt="Selected selfie"
                  className="w-full rounded-xl aspect-square object-cover"
                />
              )}

              <div className="space-y-3">
                {CHECK_STEPS.map(
                  (step) => {
                    const complete =
                      checks.includes(
                        step
                      );

                    return (
                      <div
                        key={
                          step
                        }
                        className="flex items-center gap-3 text-sm"
                      >
                        {complete ? (
                          <span className="w-6 h-6 rounded-full bg-success/10 flex items-center justify-center">
                            <Check
                              size={
                                15
                              }
                              className="text-success"
                            />
                          </span>
                        ) : (
                          <span className="w-6 h-6 rounded-full border-2 border-border border-t-navy-deep animate-spin shrink-0" />
                        )}

                        <span
                          className={
                            complete
                              ? 'text-ink'
                              : 'text-muted'
                          }
                        >
                          {step}
                        </span>
                      </div>
                    );
                  }
                )}
              </div>

              {submitting && (
                <p className="text-xs text-muted text-center">
                  Securely saving your
                  verification…
                </p>
              )}
            </div>
          </>
        )}

        {stage ===
          'done' && (
          <>
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-5">
                <Check
                  size={30}
                  className="text-success"
                />
              </div>

              <p className="text-xs text-teal font-semibold uppercase tracking-wide mb-2">
                Verification submitted
              </p>

              <h1 className="text-2xl mb-2">
                Waiting for review
              </h1>

              <p className="text-muted text-sm leading-6">
                Your photo has been
                stored securely and
                submitted for admin
                review.
              </p>
            </div>

            <div className="card space-y-4">
              <button
                type="button"
                onClick={() =>
                  navigate(
                    '/status'
                  )
                }
                className="btn-primary w-full"
              >
                View application status
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate(
                    '/dashboard'
                  )
                }
                className="btn-secondary w-full"
              >
                Back to dashboard
              </button>
            </div>
          </>
        )}

        <canvas
          ref={
            canvasRef
          }
          className="hidden"
        />
      </main>
    </div>
  );
}
