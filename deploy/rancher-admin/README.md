# Rancher-admin bootstrap manifests

Same pattern as pukauth: copy these into `BimRoss/rancher-admin/admin/apps/book-translator/` once. The `gitops-release` reusable workflow bumps the image tag on every release, but cannot create the directory.

```sh
git clone git@github.com:BimRoss/rancher-admin.git
cd rancher-admin
git checkout -b bootstrap/book-translator
mkdir -p admin/apps/book-translator
cp /path/to/book-translator.bimross.com/deploy/rancher-admin/*.yaml admin/apps/book-translator/
git add admin/apps/book-translator
git commit -m "bootstrap(book-translator): initial manifests"
git push -u origin bootstrap/book-translator
gh pr create --base main --title "bootstrap(book-translator): initial manifests"
```

Once merged, `git tag v0.1.0 && git push --tags` from this repo will land the first image.
