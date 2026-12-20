# Example commands from the book (section 6.5).
# Run step by step, adapting to your environment; this is not a ready-made script to run all at once.

# --- 6.5.8 Hands-on 3: automatic pod diagnosis
kubectl create ns lab
kubectl -n lab run bad-image --image=nginx:does-not-exist-9.9
kubectl -n lab run crash --image=busybox --restart=Always -- sh -c 'echo I failed; exit 1'
kubectl -n lab run oom --image=polinux/stress --restart=Always --limits=memory=50Mi -- stress --vm 1 --vm-bytes 200M --vm-hang 0   # --limits may not exist in newer versions: use a manifest with resources.limits
