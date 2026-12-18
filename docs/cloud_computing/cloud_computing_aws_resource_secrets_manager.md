---
title: 【IT技術の知見】AWS Secrets Manager
description: AWS Secrets Managerの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# AWS Secrets Manager

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

変数やファイルをキーバリュー型で永続化する。

永続化されている間は暗号化されており、復号したうえで、変数やファイルとして対象の AWS リソースに出力する。

Kubernetes のシークレットの概念が取り入れられている。

> - [Medium](https://medium.com/awesome-cloud/aws-difference-between-secrets-manager-and-parameter-store-systems-manager-f02686604eae)

<br>

## 02. 仕組み

### AWS リソースの連携例

AWS Lambdaの関数は、GetSecretValue APIを使ってAWS Secrets Managerからシークレットを取得する。

AWS Secrets Managerは値の復号にAWS KMSを使う。

```mermaid
flowchart LR
    n1("AWS Lambda")
    n2("AWS Secrets Manager")
    n3("AWS KMS")

    n1 <-->|GetSecretValue を呼び出す| n2
    n2 <-->|復号を要求する| n3
```

## 03. セットアップ

### Terraformによる構築

```terraform
module "secret" {
  source  = "terraform-aws-modules/secrets-manager/aws"
  version = "2.2.0"

  name       = "foo-secret"
  kms_key_id = "arn:aws:kms:ap-northeast-1:123456789012:key/11111111-2222-3333-4444-555555555555"
  secret_string = jsonencode({
    username = "foo"
    password = "example-password" # 説明用のダミー値
  })
}
```

> - [terraform-aws-modules/secrets-manager/aws (2.2.0) - Terraform Registry](https://registry.terraform.io/modules/terraform-aws-modules/secrets-manager/aws/2.2.0)

## 04. シークレットの管理とアクセス制御

<table>
  <thead>
    <tr>
      <th>設定項目</th>
      <th></th>
      <th>補足</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>シークレットタイプ</td>
      <td>機密な変数やファイルを出力する対象の AWS リソースを設定する。</td>
      <td>2022/09/09 時点では、ベーシック認証 (RDS、DocumentDB、Red など) 、それ以外の認証/認可 (API キー認証、OAuth 認可など) に関する機密な変数を管理できる。</td>
    </tr>
    <tr>
      <td>暗号化キー</td>
      <td>変数の暗号化方法を設定する。</td>
      <td></td>
    </tr>
    <tr>
      <td>変数やファイル</td>
      <td>変数やファイルをキーバリュー型で設定する。</td>
      <td>選択したシークレットタイプによって、設定できる変数が異なる。</td>
    </tr>
  </tbody>
</table>

<br>
